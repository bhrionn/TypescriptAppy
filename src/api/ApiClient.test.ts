import { ApiClient } from '../api/ApiClient';
import { Item } from '../models/Item';

describe('ApiClient', () => {
  let apiClient: ApiClient;

  beforeEach(() => {
    apiClient = new ApiClient('https://test-api.example.com');
  });

  describe('getItems', () => {
    it('should return success response structure', async () => {
      const response = await apiClient.getItems();
      expect(response).toHaveProperty('success');
    });
  });

  describe('createItem', () => {
    it('should accept item without id', async () => {
      const newItem: Omit<Item, 'id'> = {
        name: 'Test Item',
        description: 'Test Description',
      };
      const response = await apiClient.createItem(newItem);
      expect(response).toHaveProperty('success');
    });
  });

  describe('updateItem', () => {
    it('should accept partial item data', async () => {
      const updates: Partial<Item> = {
        name: 'Updated Name',
      };
      const response = await apiClient.updateItem('123', updates);
      expect(response).toHaveProperty('success');
    });
  });

  describe('deleteItem', () => {
    it('should accept item id', async () => {
      const response = await apiClient.deleteItem('123');
      expect(response).toHaveProperty('success');
    });
  });
});
