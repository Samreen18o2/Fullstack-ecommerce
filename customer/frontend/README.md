# ShopMart Customer Frontend

A modern e-commerce frontend built with Next.js 14, TypeScript, and Tailwind CSS.

## Features

- 🛍️ **Product Catalog** - Browse and search products with advanced filtering
- 🔍 **Product Details** - Detailed product pages with image galleries
- 📱 **Responsive Design** - Mobile-first design that works on all devices
- ⚡ **Fast Performance** - Optimized with Next.js 14 and modern React patterns
- 🎨 **Modern UI** - Clean, professional design with Tailwind CSS

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Backend API running on port 5000

### Installation

1. Install dependencies:
```bash
npm install
```

2. Create environment file:
```bash
cp .env.example .env.local
```

3. Update the API URL in `.env.local` if needed:
```
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

4. Start the development server:
```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
src/
├── app/                    # Next.js app directory
│   ├── page.tsx           # Home page
│   ├── products/          # Product pages
│   ├── about/             # About page
│   └── contact/           # Contact page
├── components/            # Reusable components
│   ├── ui/               # Basic UI components
│   ├── layout/           # Layout components
│   ├── product-card.tsx  # Product card component
│   └── product-filters.tsx # Product filtering
├── lib/                  # Utility functions
│   └── api.ts           # API client
└── types/               # TypeScript type definitions
    └── product.ts       # Product types
```

## API Integration

This frontend connects to the backend API running on port 5000. Make sure the backend is running before starting the frontend.

### Available Endpoints

- `GET /api/products` - List products with pagination and filters
- `GET /api/products/:id` - Get product details
- `GET /api/health` - Health check

## Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

### Tech Stack

- **Framework**: Next.js 14 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Icons**: Heroicons (via SVG)
- **Image Optimization**: Next.js Image component

## Deployment

1. Build the application:
```bash
npm run build
```

2. Start the production server:
```bash
npm run start
```

Or deploy to your preferred platform (Vercel, Netlify, etc.).

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NEXT_PUBLIC_API_URL` | Backend API URL | `http://localhost:5000/api` |

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.