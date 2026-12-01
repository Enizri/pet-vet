import { dogModelHtml, dogMood, handleModelMessage, petModelAvailable } from '@/lib/petModels';

describe('pet model', () => {
  it('offers the 3D hero for dogs only', () => {
    expect(petModelAvailable('Dog')).toBe(true);
    expect(petModelAvailable('Cat')).toBe(false);
  });

  it('is sad until a vaccine has a date', () => {
    expect(dogMood([])).toBe('sad');
    expect(dogMood([{ type: 'vaccine', occurred_at: null }])).toBe('sad');
    expect(dogMood([{ type: 'visit', occurred_at: '2026-01-01' }])).toBe('sad');
    expect(dogMood([{ type: 'vaccine', occurred_at: '2026-03-01' }])).toBe('happy');
  });

  it('reads the viewer messages and ignores anything else', () => {
    const lock = jest.fn();
    const photo = jest.fn();
    handleModelMessage('lock', lock, photo);
    handleModelMessage('unlock', lock, photo);
    handleModelMessage('nope', lock, photo);
    handleModelMessage('photo', lock, photo);
    expect(lock.mock.calls).toEqual([[true], [false], [false]]);
    expect(photo).toHaveBeenCalledTimes(1);
  });

  it('loads one still Siberian Husky and the vaccine caption', () => {
    const sad = dogModelHtml(48, 'Photo', 'Vaccination date missing');
    const happy = dogModelHtml(48, 'Photo', 'Vaccinations up to date');
    const model = 'https://cdn.3dassets.dev/assets/28145/v1/model.glb';
    expect(sad).toContain(model);
    expect(sad).toContain('camera-orbit="28deg 75deg auto"');
    expect(sad).toContain('Vaccination date missing');
    expect(sad).not.toContain('animation-name');
    expect(happy).toContain(model);
    expect(happy).toContain('camera-orbit="28deg 75deg auto"');
    expect(happy).toContain('Vaccinations up to date');
    expect(happy).not.toContain('animation-name');
  });
});
