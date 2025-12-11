import React from 'react';
import { Category } from '@/types/product';
import { Input } from './ui/input';
import { Select } from './ui/select';
import { Button } from './ui/button';

interface ProductFiltersProps {
  search: string;
  category: string;
  sortBy: string;
  onSearchChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onSortChange: (value: string) => void;
  onClearFilters: () => void;
}

const categoryOptions = [
  { value: '', label: 'All Categories' },
  { value: Category.SHIRT, label: 'Shirts' },
  { value: Category.PANTS, label: 'Pants' },
  { value: Category.BAGS, label: 'Bags' },
  { value: Category.PERFUMES, label: 'Perfumes' },
];

const sortOptions = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'price-low', label: 'Price: Low to High' },
  { value: 'price-high', label: 'Price: High to Low' },
  { value: 'name-asc', label: 'Name: A to Z' },
  { value: 'name-desc', label: 'Name: Z to A' },
];

export const ProductFilters: React.FC<ProductFiltersProps> = ({
  search,
  category,
  sortBy,
  onSearchChange,
  onCategoryChange,
  onSortChange,
  onClearFilters,
}) => {
  return (
    <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200 mb-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <Input
            label="Search Products"
            placeholder="Search by name, brand, or description..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
        
        <div>
          <Select
            label="Category"
            value={category}
            onChange={(e) => onCategoryChange(e.target.value)}
            options={categoryOptions}
          />
        </div>
        
        <div>
          <Select
            label="Sort By"
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value)}
            options={sortOptions}
          />
        </div>
        
        <div className="flex items-end">
          <Button
            variant="outline"
            onClick={onClearFilters}
            className="w-full"
          >
            Clear Filters
          </Button>
        </div>
      </div>
    </div>
  );
};
