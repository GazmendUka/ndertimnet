import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import JobRequestCreate from './JobRequestCreate';
import api from '../../api/axios';
import drafts from '../../services/jobRequestDraftService';
jest.mock('react-router-dom', () => { global.TextEncoder=require('util').TextEncoder; return jest.requireActual('react-router'); });
jest.mock('../../api/axios',()=>({get:jest.fn()}));
jest.mock('../../auth/AuthContext',()=>({useAuth:()=>({isEmailVerified:true})}));
jest.mock('../../services/jobRequestDraftService',()=>({getMyDrafts:jest.fn(),createDraft:jest.fn(),updateDraft:jest.fn()}));
jest.mock('../../components/payments/PlatformBilling',()=>({ListingPrice:()=>null}));
jest.mock('react-hot-toast',()=>({toast:{success:jest.fn(),error:jest.fn()}}));
beforeEach(()=>{
 api.get.mockImplementation(url=>Promise.resolve({data:url.includes('professions')?[{id:2,name:'Lyerje',industry_detail:{id:10,name:'Renovim'}}]:url.includes('cities')?[{id:1,name:'Prishtina'}]:{data:{}}}));
 drafts.getMyDrafts.mockResolvedValue([]);
 drafts.createDraft.mockResolvedValue({id:1,current_step:2,title:'Renovim shtepie',description:'Dua te rinovoj dhomen e ndenjes.',city:1,address:'Test',postal_code:'10000'});
 drafts.updateDraft.mockImplementation((id,data)=>Promise.resolve({id,...data}));
});
test('category is chosen in step two and persists without a specialty',async()=>{
 render(<MemoryRouter><JobRequestCreate/></MemoryRouter>);
 const broad=await screen.findByRole('button',{name:'Renovim'});
 expect(screen.queryByRole('button',{name:/Nuk jam i sigurt/})).not.toBeInTheDocument();
 expect(screen.queryByRole('button',{name:/Punime të ndryshme/})).not.toBeInTheDocument();
 fireEvent.click(broad);
 fireEvent.click(screen.getByRole('button',{name:'Vazhdo'}));
 await waitFor(()=>expect(drafts.updateDraft).toHaveBeenCalledWith(1,expect.objectContaining({industry:10,profession:null,category_mode:'',current_step:3})));
});
test('step four only asks for location, not category or specialty',async()=>{
 drafts.createDraft.mockResolvedValue({id:1,current_step:4,title:'Renovim shtepie',city:1,address:'Test',postal_code:'10000',industry:10});
 render(<MemoryRouter><JobRequestCreate/></MemoryRouter>);
 await screen.findByText('Hapi 4 nga 5');
 expect(screen.queryByText('Specialiteti *')).not.toBeInTheDocument();
 expect(screen.queryByText('Kategoria kryesore *')).not.toBeInTheDocument();
});

test.each(['mixed','unsure'])('legacy %s cannot progress until the customer explicitly selects a new category', async mode=>{
 drafts.createDraft.mockResolvedValue({id:1,current_step:2,title:'Renovim shtepie',industry:null,profession:null,category_mode:mode});
 render(<MemoryRouter><JobRequestCreate/></MemoryRouter>);
 expect(await screen.findByRole('status')).toHaveTextContent('Zgjedhja e mëparshme');
 expect(screen.getByRole('button',{name:'Vazhdo'})).toBeDisabled();
 fireEvent.click(screen.getByRole('button',{name:'Renovim'}));
 fireEvent.click(screen.getByRole('button',{name:'Vazhdo'}));
 await waitFor(()=>expect(drafts.updateDraft).toHaveBeenCalledWith(1,expect.objectContaining({industry:10,category_mode:'',current_step:3})));
});
test('legacy draft resumed at review goes back to category without submitting', async () => {
 api.get.mockImplementation(url=>Promise.resolve({data:url.includes('professions')?[{id:2,name:'Lyerje',industry_detail:{id:10,name:'Renovim'}}]:url.includes('cities')?[{id:1,name:'Prishtina'}]:{data:{first_name:'Test',last_name:'Customer',email:'local@example.test',email_verified:true,phone:'123456789',address:'Test street',postal_code:'10000',city:1}}}));
 drafts.createDraft.mockResolvedValue({id:1,current_step:5,title:'Renovim shtepie',description:'Dua te rinovoj dhomen e ndenjes.',industry:null,profession:null,category_mode:'unsure',city:1,address:'Test street',postal_code:'10000'});
 render(<MemoryRouter><JobRequestCreate/></MemoryRouter>);
 await screen.findByText('Hapi 5 nga 5');
 const consent = screen.getAllByRole('checkbox');
 consent.forEach(c=>fireEvent.click(c));
 fireEvent.click(screen.getByRole('button',{name:'Dërgo për shqyrtim'}));
 expect(await screen.findByText('Hapi 2 nga 5')).toBeInTheDocument();
 expect(screen.getByRole('status')).toHaveTextContent('Zgjedhja e mëparshme');
 expect(screen.getByRole('button',{name:'Vazhdo'})).toBeDisabled();
 expect(drafts.updateDraft).not.toHaveBeenCalled();
});
