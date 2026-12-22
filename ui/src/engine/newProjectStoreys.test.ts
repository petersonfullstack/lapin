import { afterAll, describe, expect, it } from 'vitest';
import { newProjectStoreys } from './files';
import { loadLanguage, useLang } from '../i18n';

describe('the levels of a new project', () => {
  afterAll(() => useLang.setState({ lang: 'en' }));

  it('are the engine\'s own in English, and named in the interface\'s language in another', async () => {
    expect(newProjectStoreys()).toBeUndefined();
    await loadLanguage('pt');
    useLang.setState({ lang: 'pt' });
    expect(newProjectStoreys()).toEqual([{ name: 'Fundações', elevation: -1.5, height: 1.5 }, { name: 'Térreo', elevation: 0, height: 3 }, { name: '1º pavimento', elevation: 3, height: 3 }]);
    expect(newProjectStoreys([{ name: 'Ground floor', elevation: 0, height: 3 }, { name: 'Floor 2', elevation: 6, height: 3 }, { name: 'Attic', elevation: 9, height: 3 }])?.map((s) => s.name)).toEqual(['Térreo', '2º pavimento', 'Attic']);
  });
});
