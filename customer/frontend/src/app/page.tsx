'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ProductCard } from '@/components/product-card';
import { RecentlyViewed } from '@/components/recently-viewed';
import { ProductRecommendations } from '@/components/product-recommendations';
import { apiClient } from '@/lib/api';
import { useEffect, useState, useRef } from 'react';
import { Product } from '@/types/product';
import { useAuth } from '@/contexts/AuthContext';

export default function Home() {
  const { user } = useAuth();
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [isVisible, setIsVisible] = useState<{[key: string]: boolean}>({});
  
  const sectionRefs = useRef<{[key: string]: HTMLElement | null}>({});

  useEffect(() => {
    const fetchFeaturedProducts = async () => {
      try {
        const response = await apiClient.getProducts({ limit: 6 });
        setFeaturedProducts(response.products);
      } catch (error: any) {
        // Only log in development mode
        if (process.env.NODE_ENV === 'development') {
          console.warn('Error fetching featured products:', error.message || error);
        }
        // Set empty array on error to prevent UI issues
        setFeaturedProducts([]);
      } finally {
        setLoading(false);
      }
    };

    fetchFeaturedProducts();
  }, []);

  // Scroll animation effect
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(prev => ({
              ...prev,
              [entry.target.id]: true
            }));
          }
        });
      },
      {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
      }
    );

    Object.values(sectionRefs.current).forEach((ref) => {
      if (ref) observer.observe(ref);
    });

    return () => observer.disconnect();
  }, []);

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
        {/* Background Image */}
        <div className="absolute inset-0 z-0">
          <div 
            className="w-full h-full bg-cover bg-center bg-no-repeat"
            style={{
              backgroundImage: 'url(https://images.unsplash.com/photo-1483985988355-763728e1935b?ixlib=rb-4.0.3&auto=format&fit=crop&w=2340&q=80)'
            }}
          ></div>
          <div className="absolute inset-0 bg-black/40"></div>
        </div>
        
        {/* Content */}
        <div className="relative z-10 max-w-4xl mx-auto px-6 text-center">
          <div className="animate-fade-in-up">
            <h1 className="text-5xl md:text-7xl font-serif font-light text-white mb-8 leading-tight">
              Curated
              <span className="block text-white font-medium">Essentials</span>
            </h1>
            <p className="text-lg md:text-xl text-gray-200 mb-12 max-w-2xl mx-auto font-light leading-relaxed">
              Discover thoughtfully selected pieces that define modern living. 
              Quality craftsmanship meets contemporary design.
            </p>
            <div className="flex flex-col sm:flex-row gap-6 justify-center">
              <Link href="/products">
                <Button className="gradient-button text-white px-8 py-4 rounded-full text-lg font-medium hover-lift">
                  Explore Collection
                </Button>
              </Link>
              <Link href="/about">
                <Button variant="outline" className="border-white/30 text-black hover:bg-white/10 px-8 py-4 rounded-full text-lg font-medium hover-lift backdrop-blur-sm">
                  Our Story
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Categories */}
      <section 
        id="categories"
        ref={(el) => { sectionRefs.current['categories'] = el; }}
        className={`py-20 bg-white transition-all duration-1000 ${
          isVisible['categories'] ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
        }`}
      >
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-serif font-light text-gray-900 mb-6">
              Shop by Category
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto font-light">
              Explore our carefully curated collections
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <Link href="/products?category=SHIRT" className={`group transition-all duration-700 delay-100 ${
              isVisible['categories'] ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}>
              <div className="relative aspect-square overflow-hidden rounded-lg hover-lift">
                <div 
                  className="w-full h-full bg-cover bg-center bg-no-repeat"
                  style={{
                    backgroundImage: 'url(https://images.unsplash.com/photo-1596755094514-f87e34085b2c?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80)'
                  }}
                ></div>
                <div className="absolute inset-0 bg-black/20 group-hover:bg-black/30 transition-colors duration-300"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <h3 className="text-2xl font-serif font-medium text-white">Shirts</h3>
                </div>
              </div>
            </Link>
            
            <Link href="/products?category=PANTS" className={`group transition-all duration-700 delay-200 ${
              isVisible['categories'] ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}>
              <div className="relative aspect-square overflow-hidden rounded-lg hover-lift">
                <div 
                  className="w-full h-full bg-cover bg-center bg-no-repeat"
                  style={{
                    backgroundImage: 'url(https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80)'
                  }}
                ></div>
                <div className="absolute inset-0 bg-black/20 group-hover:bg-black/30 transition-colors duration-300"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <h3 className="text-2xl font-serif font-medium text-white">Jeans</h3>
                </div>
              </div>
            </Link>
            
            <Link href="/products?category=BAGS" className={`group transition-all duration-700 delay-300 ${
              isVisible['categories'] ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}>
              <div className="relative aspect-square overflow-hidden rounded-lg hover-lift">
                <div 
                  className="w-full h-full bg-cover bg-center bg-no-repeat"
                  style={{
                    backgroundImage: 'url(https://images.unsplash.com/photo-1590874103328-eac38a683ce7?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80)'
                  }}
                ></div>
                <div className="absolute inset-0 bg-black/20 group-hover:bg-black/30 transition-colors duration-300"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <h3 className="text-2xl font-serif font-medium text-white">Handbags</h3>
                </div>
              </div>
            </Link>
            
            <Link href="/products?category=PERFUMES" className={`group transition-all duration-700 delay-500 ${
              isVisible['categories'] ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}>
              <div className="relative aspect-square overflow-hidden rounded-lg hover-lift">
                <div 
                  className="w-full h-full bg-cover bg-center bg-no-repeat"
                  style={{
                    backgroundImage: 'url(https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80)'
                  }}
                ></div>
                <div className="absolute inset-0 bg-black/20 group-hover:bg-black/30 transition-colors duration-300"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <h3 className="text-2xl font-serif font-medium text-white">Fragrances</h3>
                </div>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* Trending Products */}
      <section 
        id="trending"
        ref={(el) => { sectionRefs.current['trending'] = el; }}
        className={`py-20 bg-[#DBDED5] transition-all duration-1000 ${
          isVisible['trending'] ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
        }`}
      >
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-serif font-light text-gray-900 mb-6">
              Trending Now
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto font-light">
              Discover what&apos;s popular this season
            </p>
          </div>
          
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
              {featuredProducts.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          )}
          
          <div className="text-center">
            <Link href="/products">
              <Button className="gradient-button text-white px-8 py-4 rounded-full text-lg font-medium hover-lift">
                View All Products
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Recommended For You - Only show if user is logged in */}
      {user && (
        <section 
          id="recommended"
          ref={(el) => { sectionRefs.current['recommended'] = el; }}
          className={`py-20 bg-white transition-all duration-1000 ${
            isVisible['recommended'] ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
          }`}
        >
          <div className="max-w-6xl mx-auto px-6">
            <ProductRecommendations
              title="Recommended For You"
              userId={user.id}
              type="recommended-for-you"
              limit={8}
            />
          </div>
        </section>
      )}

      {/* Promo Banner */}
      <section className="relative py-16 text-white overflow-hidden">
        {/* Background Image */}
        <div className="absolute inset-0 z-0">
          <div 
            className="w-full h-full bg-cover bg-center bg-no-repeat"
            style={{
              backgroundImage: 'url(https://images.unsplash.com/photo-1441986300917-64674bd600d8?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80)'
            }}
          ></div>
          <div className="absolute inset-0 bg-black/60"></div>
        </div>
        
        {/* Content */}
        <div className="relative z-10 max-w-4xl mx-auto px-6 text-center">
          <h2 className="text-3xl md:text-4xl font-serif font-light mb-4">
            Free Shipping on Orders Over $100
          </h2>
          <p className="text-lg text-gray-200 mb-8 font-light">
            No minimum order required. Fast, reliable delivery to your doorstep.
          </p>
          <Link href="/products">
            <Button variant="outline" className="border-white text-black hover:bg-white hover:text-gray-900 px-8 py-4 rounded-full text-lg font-medium hover-lift backdrop-blur-sm">
              Shop Now
            </Button>
          </Link>
        </div>
      </section>

      {/* Brand Story */}
      <section 
        id="story"
        ref={(el) => { sectionRefs.current['story'] = el; }}
        className={`py-20 bg-white transition-all duration-1000 ${
          isVisible['story'] ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
        }`}
      >
        <div className="max-w-6xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="text-4xl md:text-5xl font-serif font-light text-gray-900 mb-6">
                Our Story
              </h2>
              <p className="text-lg text-gray-600 mb-6 font-light leading-relaxed">
                Founded on the principle of quality over quantity, we curate each piece with intention. 
                Our collection reflects a commitment to timeless design and sustainable practices.
              </p>
              <p className="text-lg text-gray-600 mb-8 font-light leading-relaxed">
                Every item tells a story of craftsmanship, attention to detail, and the belief that 
                great style should be accessible to everyone.
              </p>
              <Link href="/about">
                <Button variant="outline" className="border-gray-300 text-gray-700 hover:bg-gray-50 px-8 py-4 rounded-full text-lg font-medium hover-lift">
                  Learn More
                </Button>
              </Link>
            </div>
            <div className="relative">
              <div 
                className="aspect-square rounded-lg bg-cover bg-center bg-no-repeat"
                style={{
                  backgroundImage: 'url(https://images.unsplash.com/photo-1441986300917-64674bd600d8?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80)'
                }}
              ></div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section 
        id="testimonials"
        ref={(el) => { sectionRefs.current['testimonials'] = el; }}
        className={`py-20 bg-[#DBDED5] transition-all duration-1000 ${
          isVisible['testimonials'] ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
        }`}
      >
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-serif font-light text-gray-900 mb-6">
              What Our Customers Say
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto font-light">
              Real experiences from real customers
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className={`bg-white p-8 rounded-lg soft-shadow transition-all duration-700 delay-100 ${
              isVisible['testimonials'] ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}>
              <div className="flex mb-4">
                {[...Array(5)].map((_, i) => (
                  <svg key={i} className="w-5 h-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
              </div>
              <p className="text-gray-600 mb-4 font-light leading-relaxed">
                &quot;The quality is exceptional. Every piece feels carefully crafted and designed to last.&quot;
              </p>
              <div className="text-sm text-gray-500">
                <strong>Sarah M.</strong> - Verified Customer
              </div>
            </div>
            
            <div className={`bg-white p-8 rounded-lg soft-shadow transition-all duration-700 delay-200 ${
              isVisible['testimonials'] ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}>
              <div className="flex mb-4">
                {[...Array(5)].map((_, i) => (
                  <svg key={i} className="w-5 h-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
              </div>
              <p className="text-gray-600 mb-4 font-light leading-relaxed">
                &quot;Fast shipping and beautiful packaging. The attention to detail shows in every aspect.&quot;
              </p>
              <div className="text-sm text-gray-500">
                <strong>Michael R.</strong> - Verified Customer
              </div>
            </div>
            
            <div className={`bg-white p-8 rounded-lg soft-shadow transition-all duration-700 delay-300 ${
              isVisible['testimonials'] ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}>
              <div className="flex mb-4">
                {[...Array(5)].map((_, i) => (
                  <svg key={i} className="w-5 h-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
              </div>
              <p className="text-gray-600 mb-4 font-light leading-relaxed">
                &quot;Love the minimalist aesthetic. These pieces work perfectly with my existing wardrobe.&quot;
              </p>
              <div className="text-sm text-gray-500">
                <strong>Emma L.</strong> - Verified Customer
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Newsletter Signup */}
      <section 
        id="newsletter"
        ref={(el) => { sectionRefs.current['newsletter'] = el; }}
        className={`py-20 bg-white transition-all duration-1000 ${
          isVisible['newsletter'] ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
        }`}
      >
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2 className="text-4xl md:text-5xl font-serif font-light text-gray-900 mb-6">
            Stay in the Loop
          </h2>
          <p className="text-lg text-gray-600 mb-12 max-w-2xl mx-auto font-light leading-relaxed">
            Get updates on new arrivals, exclusive offers, and style inspiration delivered to your inbox.
          </p>
          
          <div className="max-w-md mx-auto">
            <div className="flex gap-4">
              <input
                type="email"
                placeholder="Enter your email"
                className="flex-1 px-6 py-4 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent"
              />
              <Button className="gradient-button text-white px-8 py-4 rounded-full font-medium hover-lift">
                Subscribe
              </Button>
            </div>
            <p className="text-sm text-gray-500 mt-4">
              We respect your privacy. Unsubscribe at any time.
            </p>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="relative py-24 overflow-hidden">
        {/* Parallax Background */}
        <div 
          className="absolute inset-0 bg-cover bg-center bg-fixed bg-no-repeat"
          style={{
            backgroundImage: 'url(https://images.unsplash.com/photo-1483985988355-763728e1935b?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80)'
          }}
        ></div>
        <div className="absolute inset-0 bg-black/50"></div>
        
        {/* Content */}
        <div className="relative z-10 max-w-6xl mx-auto px-6">
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-5xl font-serif font-light text-white mb-6">
              Our Promise
            </h2>
            <p className="text-lg text-gray-200 max-w-2xl mx-auto font-light">
              Every detail matters. We&apos;re committed to delivering an exceptional experience.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-16">
            <div className="text-center group">
              <div className="w-20 h-20 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
              </div>
              <h3 className="text-xl font-serif font-medium text-white mb-4">Thoughtful Delivery</h3>
              <p className="text-gray-200 font-light leading-relaxed">
                Carefully packaged and delivered with care to your doorstep.
              </p>
            </div>
            
            <div className="text-center group">
              <div className="w-20 h-20 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-xl font-serif font-medium text-white mb-4">Curated Quality</h3>
              <p className="text-gray-200 font-light leading-relaxed">
                Each piece is carefully selected for its quality and timeless appeal.
              </p>
            </div>
            
            <div className="text-center group">
              <div className="w-20 h-20 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
              </div>
              <h3 className="text-xl font-serif font-medium text-white mb-4">Personal Service</h3>
              <p className="text-gray-200 font-light leading-relaxed">
                Our team is here to help you find exactly what you&apos;re looking for.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Recently Viewed Section */}
      <RecentlyViewed maxItems={4} />

      {/* CTA Section */}
      <section 
        id="cta"
        ref={(el) => { sectionRefs.current['cta'] = el; }}
        className={`py-24 bg-white transition-all duration-1000 ${
          isVisible['cta'] ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
        }`}
      >
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2 className="text-4xl md:text-5xl font-serif font-light text-gray-900 mb-6">
            Begin Your Journey
          </h2>
          <p className="text-lg text-gray-600 mb-12 max-w-2xl mx-auto font-light leading-relaxed">
            Discover pieces that speak to your style and elevate your everyday.
          </p>
          <Link href="/products">
            <Button className="gradient-button text-white px-10 py-4 rounded-full text-lg font-medium hover-lift">
              Explore Collection
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}