import { fireEvent, render, screen } from '@testing-library/react-native';
import { useLocalSearchParams } from 'expo-router';

import PetRegistrationScreen from '../src/app/pets/cadastro';
import { usePets } from '../src/context/PetsContext';

jest.mock('expo-router', () => ({
  router: { back: jest.fn() },
  useLocalSearchParams: jest.fn(),
}));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: 'View' }));
jest.mock('../src/context/PetsContext', () => ({ usePets: jest.fn() }));

test('edita a data do pet em DD/MM/AAAA e envia uma data válida em ISO', async () => {
  const updatePet = jest.fn();
  jest.mocked(useLocalSearchParams).mockReturnValue({ id: 'pet-1' });
  jest.mocked(usePets).mockReturnValue({
    pets: [{ id: 'pet-1', name: 'Luna', species: 'cat', breed: null, size: null, birthDate: '2024-02-29' }],
    loading: false,
    error: null,
    refresh: jest.fn(),
    addPet: jest.fn(),
    updatePet,
    removePet: jest.fn(),
  });
  await render(<PetRegistrationScreen />);

  const birthDate = screen.getByLabelText('Data de nascimento');
  const save = screen.getByRole('button', { name: 'Salvar alterações' });
  expect(birthDate).toHaveDisplayValue('29/02/2024');

  await fireEvent.changeText(birthDate, '29022023');
  await fireEvent.press(save);
  expect(screen.getByText('Use uma data válida no formato DD/MM/AAAA.')).toBeOnTheScreen();
  expect(updatePet).not.toHaveBeenCalled();

  await fireEvent.changeText(birthDate, '05012024');
  expect(birthDate).toHaveDisplayValue('05/01/2024');
  await fireEvent.press(save);
  expect(updatePet).toHaveBeenCalledWith('pet-1', expect.objectContaining({ birthDate: '2024-01-05' }));

  await fireEvent.changeText(birthDate, '2012-01-01');
  expect(birthDate).toHaveDisplayValue('01/01/2012');
  await fireEvent.press(save);
  expect(updatePet).toHaveBeenLastCalledWith('pet-1', expect.objectContaining({ birthDate: '2012-01-01' }));
});
