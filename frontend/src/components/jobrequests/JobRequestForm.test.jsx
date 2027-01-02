import {render, screen, fireEvent} from '@testing-library/react';
import JobRequestForm from './JobRequestForm';
const professions = [{id:1,name:'Renovim',industry_detail:{id:10,name:'Ndërtim dhe renovim'}},{id:2,name:'Lyerje',industry_detail:{id:10,name:'Ndërtim dhe renovim'}}];
test.each(['mixed','unsure'])('edit keeps historic %s until the owner explicitly changes it', mode=>{
 const onSubmit = jest.fn();
 render(<JobRequestForm mode="edit" initialData={{title:'Original project',description:'Original text',category_mode:mode}} professions={professions} onSubmit={onSubmit}/>);
 const category=screen.getByRole('combobox');
 expect(category).toHaveValue(mode);
 expect(screen.getByRole('option',{name:/zgjedhja e mëparshme/})).toBeDisabled();
 fireEvent.click(screen.getByRole('button',{name:'Përditëso kërkesën'}));
 expect(onSubmit).toHaveBeenLastCalledWith(expect.objectContaining({category_mode:mode,industry:null,profession:null}));
 fireEvent.change(category,{target:{value:'10'}});
 expect(screen.queryByRole('option',{name:/zgjedhja e mëparshme/})).not.toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:'Përditëso kërkesën'}));
 expect(onSubmit).toHaveBeenLastCalledWith(expect.objectContaining({category_mode:'',industry:10,profession:null}));
});
test('new form offers only actual categories',()=>{
 render(<JobRequestForm professions={professions} onSubmit={jest.fn()}/>);
 expect(screen.queryByRole('option',{name:/Nuk jam i sigurt/})).not.toBeInTheDocument();
 expect(screen.queryByRole('option',{name:/Punime të ndryshme/})).not.toBeInTheDocument();
});
