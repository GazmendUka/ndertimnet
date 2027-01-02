import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import NotificationSettings from "./NotificationSettings";
import { useAuth } from "../auth/AuthContext";
import { getNotificationPreferences, updateNotificationPreferences } from "../services/notificationService";

jest.mock("../auth/AuthContext", () => ({ useAuth: jest.fn() }));
jest.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => true } }));
jest.mock("../services/notificationService", () => ({
  getNotificationPreferences: jest.fn(),
  updateNotificationPreferences: jest.fn(),
  registerCurrentPushDevice: jest.fn(),
  deactivateCurrentPushDevice: jest.fn(),
}));

const preferences = { push_enabled: true, active_devices: 1, chat_messages: true, offer_updates: true, payment_updates: true };

beforeEach(() => {
  jest.clearAllMocks();
  getNotificationPreferences.mockResolvedValue({ data: preferences });
  updateNotificationPreferences.mockResolvedValue({ data: { ...preferences, offer_updates: false } });
});

test("companies can opt out of matched project and offer push together", async () => {
  useAuth.mockReturnValue({ access: "synthetic", user: { role: "company" } });
  render(<NotificationSettings />);
  const toggle = await screen.findByRole("button", { name: "Kërkesat dhe ofertat" });
  expect(toggle).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByText(/Kërkesa të reja në kategoritë dhe zonat tuaja/)).toBeInTheDocument();
  fireEvent.click(toggle);
  await waitFor(() => expect(toggle).toHaveAttribute("aria-pressed", "false"));
  expect(updateNotificationPreferences).toHaveBeenCalledWith({ offer_updates: false });
});

test("private customers keep the existing offer-only wording", async () => {
  useAuth.mockReturnValue({ access: "synthetic", user: { role: "customer" } });
  render(<NotificationSettings />);
  expect(await screen.findByRole("button", { name: "Ofertat" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Kërkesat dhe ofertat" })).not.toBeInTheDocument();
});
