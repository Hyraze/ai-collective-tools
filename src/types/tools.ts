export interface Tool {
  _id?: string;
  name: string;
  url: string;
  description: string;
  tags: string[];
  category?: string;
  addedDate?: string;
  clickCount?: number;
  lastClicked?: string;
  views?: number;
  isFavorite?: boolean;
  pricing?: string;
  logoUrl?: string;
  tagline?: string;
  verified?: boolean;
  badgeVerified?: boolean;
  verifiedAt?: string;
}

export interface Category {
  name: string;
  id: string; // slug
  tools: Tool[];
}

export interface Tag {
  name: string;
  count: number;
}
