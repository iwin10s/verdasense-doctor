import { clearAllDrafts, clearDraft, readDraft, writeDraft } from '@/lib/noteDrafts';

afterEach(() => {
  vi.restoreAllMocks();
  window.sessionStorage.clear();
});

describe('note drafts (sessionStorage, plan §3 decision 37)', () => {
  it('write, read, clear one check', () => {
    writeDraft('S1-4', 'text');
    expect(readDraft('S1-4')).toBe('text');
    expect(readDraft('S1-3')).toBeNull();
    clearDraft('S1-4');
    expect(readDraft('S1-4')).toBeNull();
  });
  it('clearAllDrafts removes only drafts', () => {
    writeDraft('a', '1');
    writeDraft('b', '2');
    window.sessionStorage.setItem('other', 'x');
    clearAllDrafts();
    expect([readDraft('a'), readDraft('b')]).toEqual([null, null]);
    expect(window.sessionStorage.getItem('other')).toBe('x');
  });
  it('blocked storage: every call is a quiet no-op', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceeded');
    });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    expect(() => writeDraft('a', '1')).not.toThrow();
    expect(readDraft('a')).toBeNull();
    expect(() => clearAllDrafts()).not.toThrow();
  });
});
