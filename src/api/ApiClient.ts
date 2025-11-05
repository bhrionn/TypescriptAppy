import axios, { AxiosInstance, AxiosError } from 'axios';
import { Item, ApiResponse, ItemListResponse } from '../models/Item';

export class ApiClient {
  private client: AxiosInstance;
  private baseURL: string;

  constructor(baseURL: string = process.env.API_BASE_URL || 'https://api.example.com') {
    this.baseURL = baseURL;
    this.client = axios.create({
      baseURL: this.baseURL,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor for logging
    this.client.interceptors.request.use(
      (config) => {
        // eslint-disable-next-line no-console
        console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        // eslint-disable-next-line no-console
        console.error('API Error:', error.message);
        return Promise.reject(error);
      }
    );
  }

  async getItems(): Promise<ApiResponse<ItemListResponse>> {
    try {
      const response = await this.client.get<ItemListResponse>('/items');
      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch items',
      };
    }
  }

  async getItem(id: string): Promise<ApiResponse<Item>> {
    try {
      const response = await this.client.get<Item>(`/items/${id}`);
      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch item',
      };
    }
  }

  async createItem(item: Omit<Item, 'id'>): Promise<ApiResponse<Item>> {
    try {
      const response = await this.client.post<Item>('/items', item);
      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create item',
      };
    }
  }

  async updateItem(id: string, item: Partial<Item>): Promise<ApiResponse<Item>> {
    try {
      const response = await this.client.put<Item>(`/items/${id}`, item);
      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update item',
      };
    }
  }

  async deleteItem(id: string): Promise<ApiResponse<void>> {
    try {
      await this.client.delete(`/items/${id}`);
      return {
        success: true,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete item',
      };
    }
  }
}
