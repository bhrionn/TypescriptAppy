import { ApiClient } from './api/ApiClient';
import { ItemService } from './services/ItemService';
import { Item } from './models/Item';
import { showLoading, showError, clearForm } from './utils/dom';
import './styles.css';

class App {
  private itemService: ItemService;
  private currentEditId: string | null = null;

  constructor() {
    const apiClient = new ApiClient();
    this.itemService = new ItemService(apiClient);
    this.init();
  }

  private init(): void {
    this.setupEventListeners();
    void this.loadItems();
  }

  private setupEventListeners(): void {
    const form = document.getElementById('crud-form') as HTMLFormElement;
    const cancelBtn = document.getElementById('cancel-btn');

    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        void this.handleSubmit();
      });
    }

    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => {
        this.cancelEdit();
      });
    }
  }

  private async loadItems(): Promise<void> {
    showLoading(true);
    showError(null);
    
    try {
      const items = await this.itemService.getAllItems();
      this.renderItems(items);
    } catch (error) {
      showError(error instanceof Error ? error.message : 'Failed to load items');
    } finally {
      showLoading(false);
    }
  }

  private renderItems(items: Item[]): void {
    const container = document.getElementById('items-container');
    if (!container) return;

    if (items.length === 0) {
      container.innerHTML = '<p class="no-items">No items found. Create one to get started!</p>';
      return;
    }

    container.innerHTML = items
      .map(
        (item) => `
        <div class="item-card" data-id="${item.id || ''}">
          <h3>${this.escapeHtml(item.name)}</h3>
          <p>${this.escapeHtml(item.description)}</p>
          <div class="item-actions">
            <button class="btn-edit" data-id="${item.id || ''}">Edit</button>
            <button class="btn-delete" data-id="${item.id || ''}">Delete</button>
          </div>
        </div>
      `
      )
      .join('');

    // Attach event listeners to buttons
    container.querySelectorAll('.btn-edit').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const id = (e.target as HTMLElement).getAttribute('data-id');
        if (id) void this.editItem(id);
      });
    });

    container.querySelectorAll('.btn-delete').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const id = (e.target as HTMLElement).getAttribute('data-id');
        if (id) void this.deleteItem(id);
      });
    });
  }

  private async handleSubmit(): Promise<void> {
    const nameInput = document.getElementById('item-name') as HTMLInputElement;
    const descInput = document.getElementById('item-description') as HTMLTextAreaElement;

    if (!nameInput || !descInput) return;

    const name = nameInput.value.trim();
    const description = descInput.value.trim();

    if (!name || !description) {
      showError('Please fill in all fields');
      return;
    }

    showLoading(true);
    showError(null);

    try {
      if (this.currentEditId) {
        await this.itemService.updateItem(this.currentEditId, { name, description });
      } else {
        await this.itemService.createItem({ name, description });
      }
      clearForm();
      this.currentEditId = null;
      await this.loadItems();
    } catch (error) {
      showError(error instanceof Error ? error.message : 'Operation failed');
    } finally {
      showLoading(false);
    }
  }

  private async editItem(id: string): Promise<void> {
    showLoading(true);
    showError(null);

    try {
      const item = await this.itemService.getItemById(id);
      const nameInput = document.getElementById('item-name') as HTMLInputElement;
      const descInput = document.getElementById('item-description') as HTMLTextAreaElement;
      const idInput = document.getElementById('item-id') as HTMLInputElement;

      if (nameInput && descInput && idInput) {
        nameInput.value = item.name;
        descInput.value = item.description;
        idInput.value = item.id || '';
        this.currentEditId = item.id || null;
      }
    } catch (error) {
      showError(error instanceof Error ? error.message : 'Failed to load item');
    } finally {
      showLoading(false);
    }
  }

  private async deleteItem(id: string): Promise<void> {
    if (!confirm('Are you sure you want to delete this item?')) {
      return;
    }

    showLoading(true);
    showError(null);

    try {
      await this.itemService.deleteItem(id);
      await this.loadItems();
    } catch (error) {
      showError(error instanceof Error ? error.message : 'Failed to delete item');
    } finally {
      showLoading(false);
    }
  }

  private cancelEdit(): void {
    clearForm();
    this.currentEditId = null;
  }

  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  new App();
});
