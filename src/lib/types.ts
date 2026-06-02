export interface List {
  code: string;
  name: string;
  createdAt: number;
  expiresAt: number;
}

export interface ListItem {
  id: string;
  listCode: string;
  text: string;
  checked: boolean;
  position: number;
  createdAt: number;
}

export interface ListWithItems {
  list: List;
  items: ListItem[];
}
