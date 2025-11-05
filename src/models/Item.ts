export interface Item {
  id?: string;
  name: string;
  description: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface ItemListResponse {
  items: Item[];
  total: number;
}
