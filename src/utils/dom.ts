export function showLoading(show: boolean): void {
  const loadingElement = document.getElementById('loading');
  if (loadingElement) {
    loadingElement.style.display = show ? 'block' : 'none';
  }
}

export function showError(message: string | null): void {
  const errorElement = document.getElementById('error');
  if (errorElement) {
    if (message) {
      errorElement.textContent = message;
      errorElement.style.display = 'block';
    } else {
      errorElement.style.display = 'none';
    }
  }
}

export function clearForm(): void {
  const form = document.getElementById('crud-form') as HTMLFormElement;
  if (form) {
    form.reset();
  }
  const idInput = document.getElementById('item-id') as HTMLInputElement;
  if (idInput) {
    idInput.value = '';
  }
}
