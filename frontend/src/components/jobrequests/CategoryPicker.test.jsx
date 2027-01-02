import { render, screen, fireEvent } from '@testing-library/react';
import CategoryPicker, { projectCategories } from './CategoryPicker';
test('categories group specialties and offer accessible broad choices', () => {
  const categories = projectCategories([{id:1,name:'Lyerje',industry_detail:{id:10,name:'Renovim'}},{id:2,name:'Dysheme',industry_detail:{id:10,name:'Renovim'}}]);
  expect(categories).toHaveLength(1);
  const select=jest.fn();
  render(<CategoryPicker categories={categories} value='10' onChange={select} />);
  expect(screen.getByRole('button',{name:/Renovim/})).toHaveAttribute('aria-pressed','true');
  expect(screen.queryByRole('button',{name:/Nuk jam i sigurt/})).not.toBeInTheDocument();
  expect(screen.queryByRole('button',{name:/Punime të ndryshme/})).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button',{name:/Renovim/}));
  expect(select).toHaveBeenCalledWith('10');
  expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
});

test('specific service is optional and transport needs no subcategory', () => {
  const { OptionalSpeciality } = require('./CategoryPicker');
  const professions = [{ id: 1, name: 'Kuzhinë dhe banjo', industry_detail: { id: 10 } }, { id: 2, name: 'Dysheme', industry_detail: { id: 10 } }, { id: 3, name: 'Shpërngulje dhe transport', industry_detail: { id: 20 } }];
  const onChange = jest.fn();
  const { rerender } = render(<OptionalSpeciality professions={professions} category="10" value="" onChange={onChange} />);
  expect(screen.getByRole('combobox')).toHaveValue('');
  fireEvent.change(screen.getByRole('combobox'), { target: { value: '1' } });
  expect(onChange).toHaveBeenCalledWith('1');
  rerender(<OptionalSpeciality professions={professions} category="20" value="" onChange={onChange} />);
  expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
});

const mainCategories = [
  {id: 10, name: 'Ndërtim dhe renovim'},
  {id: 20, name: 'Pastrim dhe mirëmbajtje'},
  {id: 30, name: 'Kopsht dhe ambient i jashtëm'},
  {id: 40, name: 'Shpërngulje dhe transport'},
];
test.each(['mixed','unsure'])('legacy %s is visible as historical text, not a selectable category', mode => {
  const onChange = jest.fn();
  render(<CategoryPicker categories={mainCategories} value={mode} onChange={onChange}/>);
  expect(screen.getAllByRole('button')).toHaveLength(4);
  expect(screen.getByRole('status')).toHaveTextContent('Zgjedhja e mëparshme');
  expect(screen.getAllByRole('button').every(b=>b.getAttribute('aria-pressed')==='false')).toBe(true);
  fireEvent.click(screen.getByRole('button',{name:mainCategories[0].name}));
  expect(onChange).toHaveBeenCalledWith('10');
});
