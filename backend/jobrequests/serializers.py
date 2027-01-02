from django.utils import timezone
from rest_framework import serializers
from .models import JobRequest, JobRequestAudit, JobRequestDraft, JobRequestModerationEvent
from accounts.serializers import BasicCustomerSerializer, CompanySerializer

from locations.serializers import CitySerializer
from taxonomy.serializers import ProfessionSerializer, IndustryBriefSerializer
from locations.models import City
from taxonomy.models import Profession, Industry


def required_main_category(industry, profession, mode):
    """Resolve older specialty-only clients, but require a real active category for new jobs."""
    category = industry or (profession.industry if profession else None)
    if (mode or not category or not category.is_active
            or (profession and (not profession.is_active or profession.industry_id != category.pk))):
        raise serializers.ValidationError({
            'detail': 'Zgjidhni një kategori kryesore përpara publikimit.',
            'code': 'main_category_required',
        })
    return category


def validate_category_selection(attrs, instance=None):
    """Prevent a specialty from belonging to a different broad category."""
    if not any(k in attrs for k in ('industry', 'profession', 'category_mode')):
        return attrs
    profession = attrs.get('profession', getattr(instance, 'profession', None))
    industry = attrs.get('industry', getattr(instance, 'industry', None))
    mode = attrs.get('category_mode', getattr(instance, 'category_mode', ''))
    if 'profession' in attrs and profession and 'industry' not in attrs and not attrs.get('category_mode'):
        # Legacy clients send only a specialty. Its industry is authoritative.
        industry = profession.industry
        attrs['industry'] = industry
        mode = ''
        attrs['category_mode'] = mode
    if profession and industry and profession.industry_id != industry.pk:
        raise serializers.ValidationError({'profession': 'Specialiteti nuk i përket kategorisë së zgjedhur.'})
    if mode and (industry or profession):
        raise serializers.ValidationError({'category_mode': 'Zgjidhni kategorinë ose punime të ndryshme / nuk jam i sigurt.'})
    return attrs


# ------------------------------------------------------------
# ✅ Minimal Offer serializers (inline, undviker import-cirklar)
# ------------------------------------------------------------

class OfferVersionPublicSerializer(serializers.Serializer):
    def to_representation(self, instance):
        from offers.contact_policy import safe_text
        data = super().to_representation(instance)
        request = self.context.get("request")
        own = bool(request and request.user.pk == instance.offer.company.user_id)
        if not own and not instance.offer.can_view_lead_details():
            for field in ("presentation_text", "duration_text", "includes_text", "excludes_text", "payment_terms"):
                data[field] = safe_text(data.get(field, ""))
        return data

    version_number = serializers.IntegerField()
    presentation_text = serializers.CharField()
    can_start_from = serializers.DateField(allow_null=True)
    duration_text = serializers.CharField()
    price_type = serializers.CharField()
    price_amount = serializers.DecimalField(max_digits=10, decimal_places=2, allow_null=True)
    estimated_hours = serializers.DecimalField(max_digits=8, decimal_places=2, allow_null=True)
    estimated_total = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    currency = serializers.CharField()
    includes_text = serializers.CharField()
    excludes_text = serializers.CharField()
    payment_terms = serializers.CharField()
    is_signed = serializers.BooleanField()
    signed_at = serializers.DateTimeField(allow_null=True)


class OfferPublicSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    company = CompanySerializer(read_only=True)
    status = serializers.CharField()
    round_number = serializers.IntegerField()
    lead_unlocked = serializers.BooleanField(source="can_view_lead_details", read_only=True)
    created_at = serializers.DateTimeField()
    updated_at = serializers.DateTimeField()
    accepted_at = serializers.DateTimeField(allow_null=True)
    rejected_at = serializers.DateTimeField(allow_null=True)
    current_version = serializers.SerializerMethodField()
    accepted_version = OfferVersionPublicSerializer(allow_null=True, required=False)

    def get_current_version(self, obj):
        request = self.context.get("request")
        v = obj.customer_version() if request and request.user.role == "customer" else obj.current_version
        return OfferVersionPublicSerializer(v, context=self.context).data if v else None


# ------------------------------------------------------------
# 🔎 AUDIT LOG SERIALIZER
# ------------------------------------------------------------

class JobRequestAuditSerializer(serializers.ModelSerializer):
    company = CompanySerializer(read_only=True)

    class Meta:
        model = JobRequestAudit
        fields = ["id", "action", "message", "company", "created_at"]


class JobRequestModerationEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = JobRequestModerationEvent
        fields = ["id", "status", "note", "created_at"]


# ------------------------------------------------------------
# 🧾 JOB REQUEST LIST SERIALIZER (COMPANY)
# ------------------------------------------------------------

class JobRequestListSerializer(serializers.ModelSerializer):
    def to_representation(self, instance):
        from offers.contact_policy import safe_text
        data = super().to_representation(instance)
        request = self.context.get("request")
        if not request or request.user.pk != instance.customer_id:
            for field in ("title", "description"):
                data[field] = safe_text(data.get(field, ""))
        return data

    has_offer = serializers.SerializerMethodField()
    customer = serializers.SerializerMethodField()
    moderation_note = serializers.SerializerMethodField()

    city_detail = CitySerializer(source="city", read_only=True)
    profession_detail = ProfessionSerializer(source="profession", read_only=True)
    industry_detail = IndustryBriefSerializer(source="industry", read_only=True)

    class Meta:
        model = JobRequest
        fields = [
            "id",
            "title",
            "description",
            "budget",
            "is_active",
            "inactive_marked_at",
            "status",
            "is_completed",
            "created_at",
            "city_detail",
            "profession_detail",
            "industry_detail",
            "category_mode",
            "customer",
            "has_offer",
            "moderation_status",
            "moderation_note",
            "submitted_at",
            "published_at",
        ]

    def _get_company(self):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return None
        return getattr(request.user, "company_profile", None)

    def get_has_offer(self, obj):
        company = self._get_company()
        if not company:
            return False
        return obj.offers.filter(company=company).exists()

    def get_customer(self, obj):
        company = self._get_company()
        if not company:
            return None

        offer = obj.offers.filter(company=company).first()
        if not offer or not offer.can_view_lead_details():
            return None

        return {"id": obj.customer_id}

    def get_moderation_note(self, obj):
        request = self.context.get("request")
        user = getattr(request, "user", None)
        if user and (user.is_superuser or obj.customer_id == user.id):
            return obj.moderation_note
        return ""


# ------------------------------------------------------------
# 🏗️ JOB REQUEST SERIALIZER (MAIN)
# ------------------------------------------------------------

class JobRequestSerializer(serializers.ModelSerializer):
    def validate(self, attrs):
        attrs = validate_category_selection(attrs, self.instance)
        if self.instance is None:
            attrs['industry'] = required_main_category(attrs.get('industry'), attrs.get('profession'), attrs.get('category_mode', ''))
        return attrs

    industry = serializers.PrimaryKeyRelatedField(queryset=Industry.objects.filter(is_active=True), required=False, allow_null=True)
    customer = serializers.SerializerMethodField()
    city_detail = CitySerializer(source="city", read_only=True)
    profession_detail = ProfessionSerializer(source="profession", read_only=True)
    industry_detail = IndustryBriefSerializer(source="industry", read_only=True)

    audit_logs = serializers.SerializerMethodField()
    lead_unlocked = serializers.SerializerMethodField()

    offers_count = serializers.IntegerField(read_only=True)
    offers_left = serializers.SerializerMethodField()
    extra_offers_added = serializers.IntegerField(read_only=True)

    offers = serializers.SerializerMethodField()
    winner_offer = serializers.SerializerMethodField()
    winner = serializers.SerializerMethodField()
    moderation_events = serializers.SerializerMethodField()
    moderation_note = serializers.SerializerMethodField()

    city = serializers.PrimaryKeyRelatedField(queryset=City.objects.all(), write_only=True)
    profession = serializers.PrimaryKeyRelatedField(queryset=Profession.objects.filter(is_active=True), write_only=True, required=False, allow_null=True)

    class Meta:
        model = JobRequest

        fields = [
            "id",
            "customer",
            "title",
            "description",
            "budget",
            "city",
            "profession",
            "industry",
            "category_mode",
            "city_detail",
            "profession_detail",
            "industry_detail",
            "address",
            "postal_code",
            "created_at",
            "updated_at",
            "is_active",
            "inactive_marked_at",
            "lead_unlocked",
            "max_offers",
            "offers_count",
            "offers_left",
            "extra_offers_added",
            "last_offer_at",
            "is_reopened",
            "reopened_at",
            "is_completed",
            "status",
            "completed_at",
            "expires_at",
            "offers",
            "winner_offer",
            "audit_logs",
            "winner",
            "moderation_status",
            "moderation_note",
            "submitted_at",
            "moderation_updated_at",
            "published_at",
            "moderation_events",
        ]

        read_only_fields = (
            "status", "completed_at", "is_completed",
            "inactive_marked_at",
            "customer",
            "created_at",
            "last_offer_at",
            "reopened_at",
            "updated_at",
            "is_active",
            "inactive_marked_at",
            "moderation_status",
            "moderation_note",
            "submitted_at",
            "moderation_updated_at",
            "published_at",
        )

    def to_representation(self, instance):
        data = super().to_representation(instance)
        user = self._get_request_user()
        owner = bool(user and (user.is_superuser or instance.customer_id == user.pk))
        offer = self._get_company_offer(instance) if not owner else None
        if not owner and not (offer and offer.can_view_lead_details()):
            data["address"] = None
            data["postal_code"] = None
            from offers.contact_policy import safe_text
            data["description"] = safe_text(data.get("description", ""))
            data["title"] = safe_text(data.get("title", ""))
        return data

    def _get_request_user(self):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return None
        return request.user

    def _get_company(self):
        user = self._get_request_user()
        return getattr(user, "company_profile", None) if user else None

    def _get_company_offer(self, obj):
        company = self._get_company()
        if not company:
            return None
        return obj.offers.filter(company=company).select_related("company", "current_version").first()

    def get_customer(self, obj):
        user = self._get_request_user()
        if not user:
            return None

        role = getattr(user, "role", None)
        if not getattr(obj.customer, "customer_profile", None):
            return None

        if role == "customer":
            return BasicCustomerSerializer(
                obj.customer.customer_profile
            ).data

        if role == "company":
            offer = self._get_company_offer(obj)
            if not offer or not offer.can_view_lead_details():
                return None
            return BasicCustomerSerializer(
                obj.customer.customer_profile
            ).data

        return None

    def get_lead_unlocked(self, obj):
        offer = self._get_company_offer(obj)
        return bool(offer and offer.can_view_lead_details())

    def get_audit_logs(self, obj):
        user = self._get_request_user()
        if not user:
            return []

        role = getattr(user, "role", None)

        if role == "customer":
            return JobRequestAuditSerializer(
                obj.audit_logs.all().order_by("-created_at"), many=True
            ).data

        if role == "company":
            offer = self._get_company_offer(obj)
            if not offer or not offer.can_view_lead_details():
                return []
            return JobRequestAuditSerializer(
                obj.audit_logs.all().order_by("-created_at"), many=True
            ).data

        return []

    def get_moderation_events(self, obj):
        user = self._get_request_user()
        if not user or (getattr(user, "role", None) != "customer" and not user.is_superuser):
            return []
        return JobRequestModerationEventSerializer(obj.moderation_events.all(), many=True).data

    def get_moderation_note(self, obj):
        user = self._get_request_user()
        if user and (user.is_superuser or obj.customer_id == user.id):
            return obj.moderation_note
        return ""

    def get_offers_left(self, obj):
        company = self._get_company()
        return company.free_offers_remaining if company else 0

    def get_offers(self, obj):
        user = self._get_request_user()
        if not user:
            return []

        role = getattr(user, "role", None)

        if role == "customer":
            qs = obj.offers.filter(versions__is_signed=True).distinct().select_related("company", "current_version").order_by("-created_at")
            return OfferPublicSerializer(qs, many=True, context=self.context).data

        if role == "company":
            offer = self._get_company_offer(obj)
            return OfferPublicSerializer([offer], many=True, context=self.context).data if offer else []

        return []

    def get_winner_offer(self, obj):
        if not obj.winner_offer_id:
            return None

        user = self._get_request_user()
        if not user:
            return None

        role = getattr(user, "role", None)

        if role == "customer":
            offer = obj.winner_offer
            offer = type(offer).objects.select_related("company", "current_version").get(pk=offer.pk)
            return OfferPublicSerializer(offer, context=self.context).data

        if role == "company":
            offer = self._get_company_offer(obj)
            if not offer or not offer.can_view_lead_details():
                return None
            if offer.id != obj.winner_offer_id:
                return None
            return OfferPublicSerializer(offer, context=self.context).data

        return None
    
    def get_winner(self, obj):
        if not obj.winner_offer:
            return None

        user = self._get_request_user()
        if not user:
            return None

        role = getattr(user, "role", None)

        # Customer → full data
        if role == "customer":
            offer = obj.winner_offer

            return {
                "company": CompanySerializer(obj.winner_company, context=self.context).data if obj.winner_company else None,
                "price": obj.winner_price,
                "offer": OfferPublicSerializer(offer, context=self.context).data,
            }

        # Company → endast om lead unlocked + rätt company
        if role == "company":
            offer = self._get_company_offer(obj)

            if not offer or not offer.can_view_lead_details():
                return None

            if offer.id != obj.winner_offer_id:
                return None

            return {
                "company": CompanySerializer(obj.winner_company, context=self.context).data if obj.winner_company else None,
                "price": obj.winner_price,
                "offer": OfferPublicSerializer(offer, context=self.context).data,
            }

        return None


    def create(self, validated_data):
        request = self.context.get("request")
        user = request.user if request else None

        if not user:
            raise serializers.ValidationError("User not found")

        customer_profile = getattr(user, "customer_profile", None)
        if not customer_profile:
            raise serializers.ValidationError("Customer profile not found")

        # Autofill
        if not validated_data.get("address"):
            validated_data["address"] = customer_profile.address or ""

        if not validated_data.get("postal_code"):
            validated_data["postal_code"] = customer_profile.postal_code or ""

        if "city" not in validated_data and customer_profile.city:
            validated_data["city"] = customer_profile.city

        # FK till USER (inte profile!)
        validated_data["customer"] = user
        validated_data["moderation_status"] = JobRequest.MODERATION_PENDING
        validated_data["moderation_note"] = ""
        validated_data["submitted_at"] = timezone.now()
        validated_data["is_active"] = False
        validated_data["expires_at"] = None

        return super().create(validated_data)


# ------------------------------------------------------------
# 🆕 JOB REQUEST DRAFT SERIALIZER
# ------------------------------------------------------------

class JobRequestDraftSerializer(serializers.ModelSerializer):
    def validate(self, attrs):
        return validate_category_selection(attrs, self.instance)

    industry = serializers.PrimaryKeyRelatedField(queryset=Industry.objects.filter(is_active=True), required=False, allow_null=True)

    city = serializers.PrimaryKeyRelatedField(queryset=City.objects.all(), required=False, allow_null=True)
    profession = serializers.PrimaryKeyRelatedField(queryset=Profession.objects.filter(is_active=True), required=False, allow_null=True)

    class Meta:
        model = JobRequestDraft
        fields = [
            "id",
            "title",
            "description",
            "budget",
            "city",
            "profession",
            "industry",
            "category_mode",
            "current_step",
            "is_submitted",
            "submitted_job",
            "created_at",
            "updated_at",
            "address",
            "postal_code",
        ]
        read_only_fields = ["id", "is_submitted", "submitted_job", "created_at", "updated_at"]

        extra_kwargs = {
            "title": {"required": False, "allow_blank": True},
            "description": {"required": False, "allow_blank": True},
            "budget": {"required": False, "allow_null": True},
            "address": {"required": False, "allow_blank": True},
            "postal_code": {"required": False, "allow_blank": True},
            "current_step": {"required": False},
        }

    def validate_current_step(self, value):
        if value < 1 or value > 6:
            raise serializers.ValidationError("current_step must be between 1 and 6.")
        return value

    # 🔥 ADD THIS
    def create(self, validated_data):
        request = self.context.get("request")
        user = request.user if request else None

        if not user:
            raise serializers.ValidationError("User not found")

        validated_data["customer"] = user

        if "current_step" not in validated_data:
            validated_data["current_step"] = 1

        return super().create(validated_data)


class JobRequestUpdateSerializer(serializers.ModelSerializer):
    industry = serializers.PrimaryKeyRelatedField(queryset=Industry.objects.filter(is_active=True), required=False, allow_null=True)

    def validate(self, attrs):
        attrs = validate_category_selection(attrs, self.instance)
        instance = self.instance
        if instance and any(k in attrs for k in ('industry', 'profession', 'category_mode')):
            previous = (instance.industry, instance.profession, instance.category_mode)
            proposed = (attrs.get('industry', previous[0]), attrs.get('profession', previous[1]), attrs.get('category_mode', previous[2]))
            # Unchanged historic classifications can survive unrelated edits, but
            # an updated classification cannot introduce a new ambiguous value.
            if proposed != previous:
                attrs['industry'] = required_main_category(*proposed)
        return attrs

    title = serializers.CharField(required=False, allow_blank=False)
    description = serializers.CharField(required=False, allow_blank=True)
    budget = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        required=False,
        allow_null=True
    )
    profession = serializers.PrimaryKeyRelatedField(
        queryset=Profession.objects.filter(is_active=True),
        required=False,
        allow_null=True
    )

    class Meta:
        model = JobRequest
        fields = ["title", "description", "budget", "profession", "industry", "category_mode"]
