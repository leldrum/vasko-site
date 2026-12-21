import { environment } from '../../environments/environment';
import { mediaUrl, safeExternalUrl, safeInternalPath } from './url';

describe('utils/url', () => {
  describe('safeExternalUrl', () => {
    it('accepte les URL http et https absolues', () => {
      expect(safeExternalUrl('https://maps.google.com/?q=Caen')).toBe('https://maps.google.com/?q=Caen');
      expect(safeExternalUrl('http://example.org/')).toBe('http://example.org/');
    });

    it('supprime les espaces autour de l\'URL', () => {
      expect(safeExternalUrl('  https://example.org/a  ')).toBe('https://example.org/a');
    });

    it('refuse javascript:, y compris en majuscules ou précédé d\'espaces', () => {
      expect(safeExternalUrl('javascript:alert(1)')).toBeNull();
      expect(safeExternalUrl('JavaScript:alert(1)')).toBeNull();
      expect(safeExternalUrl('  javascript:alert(document.cookie)')).toBeNull();
    });

    it('refuse data:, vbscript:, file: et mailto:', () => {
      expect(safeExternalUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
      expect(safeExternalUrl('vbscript:msgbox(1)')).toBeNull();
      expect(safeExternalUrl('file:///etc/passwd')).toBeNull();
      expect(safeExternalUrl('mailto:a@b.fr')).toBeNull();
    });

    it('refuse les URL relatives ou illisibles', () => {
      expect(safeExternalUrl('/concert')).toBeNull();
      expect(safeExternalUrl('//evil.example/x')).toBeNull();
      expect(safeExternalUrl('www.example.org')).toBeNull();
      expect(safeExternalUrl('pas une url')).toBeNull();
    });

    it('renvoie null sans valeur', () => {
      expect(safeExternalUrl(null)).toBeNull();
      expect(safeExternalUrl(undefined)).toBeNull();
      expect(safeExternalUrl('')).toBeNull();
    });
  });

  describe('mediaUrl', () => {
    it('préfixe un chemin relatif par l\'URL de l\'API', () => {
      expect(mediaUrl('/medias/file/abc.jpg')).toBe(`${environment.apiUrl}/medias/file/abc.jpg`);
    });

    it('garde une URL absolue https telle quelle', () => {
      expect(mediaUrl('https://api.vasko-music.fr/medias/file/a.jpg'))
        .toBe('https://api.vasko-music.fr/medias/file/a.jpg');
    });

    it('refuse un chemin protocole-relatif (//domaine)', () => {
      expect(mediaUrl('//evil.example/a.jpg')).toBeNull();
    });

    it('refuse javascript:, data: et les chemins sans / initial', () => {
      expect(mediaUrl('javascript:alert(1)')).toBeNull();
      expect(mediaUrl('data:image/png;base64,AAAA')).toBeNull();
      expect(mediaUrl('medias/file/a.jpg')).toBeNull();
    });

    it('renvoie null sans valeur', () => {
      expect(mediaUrl(null)).toBeNull();
      expect(mediaUrl(undefined)).toBeNull();
      expect(mediaUrl('')).toBeNull();
    });
  });

  describe('safeInternalPath', () => {
    it('garde un chemin interne avec sa query et son ancre', () => {
      expect(safeInternalPath('/admin/setlist?onglet=repertoire#x')).toBe('/admin/setlist?onglet=repertoire#x');
    });

    it('refuse les redirections vers un autre domaine (open redirect)', () => {
      expect(safeInternalPath('//evil.example')).toBe('/');
      expect(safeInternalPath('/\\evil.example')).toBe('/');
      expect(safeInternalPath('https://evil.example')).toBe('/');
      expect(safeInternalPath('javascript:alert(1)')).toBe('/');
    });

    it('refuse un chemin relatif', () => {
      expect(safeInternalPath('admin')).toBe('/');
    });

    it('utilise le repli fourni pour une valeur absente ou refusée', () => {
      expect(safeInternalPath(null, '/admin')).toBe('/admin');
      expect(safeInternalPath(undefined, '/admin')).toBe('/admin');
      expect(safeInternalPath('', '/admin')).toBe('/admin');
      expect(safeInternalPath('//evil.example', '/admin')).toBe('/admin');
    });
  });
});
