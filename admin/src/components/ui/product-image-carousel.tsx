'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { ProductImage } from '@/components/ui/product-image'
import { ChevronLeft, ChevronRight, Package } from 'lucide-react'

interface ProductImageCarouselProps {
  images: Array<{
    url: string
    alt?: string
  }>
  productName: string
  className?: string
}

export function ProductImageCarousel({ 
  images, 
  productName, 
  className = "aspect-square bg-gray-100 relative" 
}: ProductImageCarouselProps) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0)

  if (images.length === 0) {
    return (
      <div className={className}>
        <div className="w-full h-full flex items-center justify-center">
          <Package className="h-12 w-12 text-gray-400" />
        </div>
      </div>
    )
  }

  const goToPrevious = (e: React.MouseEvent) => {
    e.stopPropagation() // Prevent card click
    setCurrentImageIndex(prev => 
      prev === 0 ? images.length - 1 : prev - 1
    )
  }

  const goToNext = (e: React.MouseEvent) => {
    e.stopPropagation() // Prevent card click
    setCurrentImageIndex(prev => 
      prev === images.length - 1 ? 0 : prev + 1
    )
  }

  return (
    <div className={className}>
      <ProductImage
        src={images[currentImageIndex].url}
        alt={images[currentImageIndex].alt || productName}
        className="w-full h-full object-cover"
      />
      
      {/* Navigation Arrows - only show if more than 1 image */}
      {images.length > 1 && (
        <>
          <Button
            variant="outline"
            size="icon"
            className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white shadow-md"
            onClick={goToPrevious}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          
          <Button
            variant="outline"
            size="icon"
            className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white shadow-md"
            onClick={goToNext}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </>
      )}

      {/* Image Indicators - only show if more than 1 image */}
      {images.length > 1 && (
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
          {images.map((_, index) => (
            <button
              key={index}
              className={`w-2 h-2 rounded-full transition-colors ${
                index === currentImageIndex 
                  ? 'bg-white' 
                  : 'bg-white/50'
              }`}
              onClick={(e) => {
                e.stopPropagation() // Prevent card click
                setCurrentImageIndex(index)
              }}
            />
          ))}
        </div>
      )}
    </div>
  )
}
