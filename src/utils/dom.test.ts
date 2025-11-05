import { showLoading, showError, clearForm } from '../utils/dom';

describe('DOM Utils', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <div id="loading" style="display: none;">Loading...</div>
      <div id="error" style="display: none;"></div>
      <form id="crud-form">
        <input type="hidden" id="item-id" />
        <input type="text" id="item-name" />
      </form>
    `;
  });

  describe('showLoading', () => {
    it('should show loading element when true', () => {
      showLoading(true);
      const loadingElement = document.getElementById('loading');
      expect(loadingElement?.style.display).toBe('block');
    });

    it('should hide loading element when false', () => {
      showLoading(false);
      const loadingElement = document.getElementById('loading');
      expect(loadingElement?.style.display).toBe('none');
    });
  });

  describe('showError', () => {
    it('should show error message', () => {
      showError('Test error');
      const errorElement = document.getElementById('error');
      expect(errorElement?.style.display).toBe('block');
      expect(errorElement?.textContent).toBe('Test error');
    });

    it('should hide error when null', () => {
      showError(null);
      const errorElement = document.getElementById('error');
      expect(errorElement?.style.display).toBe('none');
    });
  });

  describe('clearForm', () => {
    it('should reset form and clear hidden id', () => {
      const nameInput = document.getElementById('item-name') as HTMLInputElement;
      const idInput = document.getElementById('item-id') as HTMLInputElement;

      nameInput.value = 'Test Name';
      idInput.value = '123';

      clearForm();

      expect(nameInput.value).toBe('');
      expect(idInput.value).toBe('');
    });
  });
});
