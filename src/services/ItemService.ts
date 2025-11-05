import { ApiClient } from '../api/ApiClient';
import { Item } from '../models/Item';

export class ItemService {
  private apiClient: ApiClient;

  constructor(apiClient: ApiClient) {
    this.apiClient = apiClient;
  }

  async getAllItems(): Promise<Item[]> {
    const response = await this.apiClient.getItems();
    if (response.success && response.data) {
      return response.data.items;
    }
    throw new Error(response.error || 'Failed to fetch items');
  }

  async getItemById(id: string): Promise<Item> {
    const response = await this.apiClient.getItem(id);
    if (response.success && response.data) {
      return response.data;
    }
    throw new Error(response.error || 'Failed to fetch item');
  }

  async createItem(item: Omit<Item, 'id'>): Promise<Item> {
    const response = await this.apiClient.createItem(item);
    if (response.success && response.data) {
      return response.data;
    }
    throw new Error(response.error || 'Failed to create item');
  }

  async updateItem(id: string, item: Partial<Item>): Promise<Item> {
    const response = await this.apiClient.updateItem(id, item);
    if (response.success && response.data) {
      return response.data;
    }
    throw new Error(response.error || 'Failed to update item');
  }

  async deleteItem(id: string): Promise<void> {
    const response = await this.apiClient.deleteItem(id);
    if (!response.success) {
      throw new Error(response.error || 'Failed to delete item');
    }
  }
}
