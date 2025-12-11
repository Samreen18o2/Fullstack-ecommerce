# Marketing Admin Panel

A comprehensive Next.js admin panel for managing products including shirts, pants, bags, and perfumes.

## Features

- **Dashboard**: Overview of products, sales, and inventory
- **Product Management**: Full CRUD operations for products
- **Categories**: Support for Shirts, Pants, Bags, and Perfumes
- **Image Management**: Upload and manage product images
- **Search & Filters**: Find products by name, category, brand, etc.
- **Responsive Design**: Modern UI that works on all devices
- **Backend Integration**: Connects to the Express + MongoDB API from the backend service

## Tech Stack

- **Frontend**: Next.js 14, React, TypeScript
- **Styling**: Tailwind CSS
- **Backend API**: Express + MongoDB (see `../backend`)
- **Icons**: Lucide React
- **UI Components**: Custom components with shadcn/ui design system

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd marketing-admin-panel
```

2. Install dependencies:
```bash
npm install
```

3. Configure your API URL in `.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```
Ensure the backend in `../backend` is running and reachable at this URL.

4. Start the development server:
```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
src/
├── app/
│   ├── admin/
│   │   ├── layout.tsx          # Admin layout with sidebar
│   │   ├── page.tsx            # Dashboard
│   │   └── products/
│   │       ├── page.tsx        # Products listing
│   │       ├── new/page.tsx    # Add new product
│   │       └── [id]/
│   │           ├── page.tsx    # Product details
│   │           └── edit/page.tsx # Edit product
│   └── api/                    # Lightweight Next API routes for contact/messages
│   └── globals.css
├── components/
│   ├── forms/
│   │   └── product-form.tsx    # Product form component
│   ├── layout/
│   │   ├── admin-layout.tsx    # Main admin layout
│   │   ├── header.tsx          # Top navigation
│   │   └── sidebar.tsx         # Side navigation
│   └── ui/                     # Reusable UI components
├── lib/
│   ├── api.ts                 # REST client for the Express backend
│   ├── messages.ts            # In-memory contact/message helpers
│   └── utils.ts               # Utility functions
└── types/                     # Shared types
```

## Backend API

Product data and user management are served by the Express/MongoDB backend in `../backend`. Set `NEXT_PUBLIC_API_URL` to point to that service (defaults to `http://localhost:5000/api`). Refer to the backend README for the latest endpoint list.

## Features Overview

### Dashboard
- Product statistics
- Recent products
- Quick actions
- Low stock alerts

### Product Management
- Add new products with all details
- Edit existing products
- Delete products with confirmation
- View detailed product information
- Manage product images
- Track inventory levels

### Search & Filtering
- Search by product name, description, or brand
- Filter by category
- Pagination for large product lists
- Sort by creation date

### Image Management
- Add multiple images per product
- Set primary image
- Support for external image URLs
- Alt text for accessibility

## Customization

### Adding New Categories
Update category options in the product form and ensure the backend schema/validation is kept in sync.

### Styling
The application uses Tailwind CSS with a custom design system. Colors and styling can be customized in:
- `tailwind.config.ts` - Tailwind configuration
- `src/app/globals.css` - Global styles and CSS variables

## Deployment

### Vercel (Recommended)
1. Push your code to GitHub
2. Connect your repository to Vercel
3. Set environment variables if needed
4. Deploy

### Other Platforms
The application can be deployed to any platform that supports Next.js:
- Netlify
- Railway
- DigitalOcean App Platform
- AWS Amplify

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is open source and available under the [MIT License](LICENSE).

## Support

For support, please open an issue in the GitHub repository or contact the development team.