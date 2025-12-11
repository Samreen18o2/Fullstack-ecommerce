'use client'

import { useState, useRef } from 'react'
import { Button } from './button'
import { Card, CardContent, CardHeader, CardTitle } from './card'
import { Upload, X, FileText, AlertCircle, CheckCircle2 } from 'lucide-react'
import { apiClient, CreateProductData } from '@/lib/api'
import * as XLSX from 'xlsx'

interface ImportProductsModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export function ImportProductsModal({ isOpen, onClose, onSuccess }: ImportProductsModalProps) {
  const [file, setFile] = useState<File | null>(null)
  const [isImporting, setIsImporting] = useState(false)
  const [importResult, setImportResult] = useState<{
    success: number
    failed: number
    errors: Array<{ row: number; error: string }>
  } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  if (!isOpen) return null

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      if (
        selectedFile.type === 'text/csv' ||
        selectedFile.type === 'application/vnd.ms-excel' ||
        selectedFile.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
        selectedFile.name.endsWith('.csv') ||
        selectedFile.name.endsWith('.xlsx') ||
        selectedFile.name.endsWith('.xls')
      ) {
        setFile(selectedFile)
        setImportResult(null)
      } else {
        alert('Please select a CSV or Excel file (.csv, .xlsx, .xls)')
      }
    }
  }

  const parseCSVLine = (line: string): string[] => {
    const result: string[] = []
    let current = ''
    let inQuotes = false

    for (let i = 0; i < line.length; i++) {
      const char = line[i]
      
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"'
          i++ // Skip next quote
        } else {
          inQuotes = !inQuotes
        }
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim())
        current = ''
      } else {
        current += char
      }
    }
    
    result.push(current.trim())
    return result
  }

  const parseCSV = (text: string): CreateProductData[] => {
    const lines = text.split('\n').filter(line => line.trim())
    if (lines.length < 2) {
      throw new Error('CSV file must have at least a header row and one data row')
    }

    const headers = parseCSVLine(lines[0]).map(h => h.trim().toLowerCase().replace(/"/g, ''))
    const products: CreateProductData[] = []

    for (let i = 1; i < lines.length; i++) {
      const values = parseCSVLine(lines[i]).map(v => v.replace(/^"|"$/g, ''))
      if (values.length === 0 || values.every(v => !v)) continue

      const product: any = {}
      
      headers.forEach((header, index) => {
        const value = values[index] || ''
        if (header === 'name') product.name = value
        else if (header === 'description') product.description = value
        else if (header === 'price') product.price = parseFloat(value) || 0
        else if (header === 'category') product.category = value.toUpperCase()
        else if (header === 'brand') product.brand = value
        else if (header === 'size') product.size = value
        else if (header === 'color') product.color = value
        else if (header === 'material') product.material = value
        else if (header === 'stock') product.stock = parseInt(value) || 0
        else if (header === 'isactive') product.isActive = value.toLowerCase() === 'true' || value === '1'
        else if (header === 'images') product.images = value
      })

      if (product.name && product.price && product.category) {
        products.push({
          name: product.name,
          description: product.description || '',
          price: product.price,
          category: product.category as any,
          brand: product.brand,
          size: product.size,
          color: product.color,
          material: product.material,
          stock: product.stock || 0,
          images: product.images ? (product.images.includes(',') ? product.images.split(',').map((url: string) => ({ url: url.trim() })) : [{ url: product.images.trim() }]) : []
        })
      }
    }

    return products
  }

  const parseExcel = async (file: File): Promise<CreateProductData[]> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target?.result as ArrayBuffer)
          const workbook = XLSX.read(data, { type: 'array' })
          
          // Get the first worksheet
          const firstSheetName = workbook.SheetNames[0]
          const worksheet = workbook.Sheets[firstSheetName]
          
          // Convert to JSON
          const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' })
          
          if (jsonData.length < 2) {
            throw new Error('Excel file must have at least a header row and one data row')
          }

          // Get headers from first row
          const headers = (jsonData[0] as string[]).map(h => String(h).trim().toLowerCase())
          const products: CreateProductData[] = []

          // Process data rows
          for (let i = 1; i < jsonData.length; i++) {
            const row = jsonData[i] as any[]
            if (!row || row.length === 0 || row.every(v => !v)) continue

            const product: any = {}
            
            headers.forEach((header, index) => {
              const value = row[index] ? String(row[index]).trim() : ''
              if (header === 'name') product.name = value
              else if (header === 'description') product.description = value
              else if (header === 'price') product.price = parseFloat(value) || 0
              else if (header === 'category') product.category = value.toUpperCase()
              else if (header === 'brand') product.brand = value
              else if (header === 'size') product.size = value
              else if (header === 'color') product.color = value
              else if (header === 'material') product.material = value
              else if (header === 'stock') product.stock = parseInt(value) || 0
              else if (header === 'isactive') product.isActive = value.toLowerCase() === 'true' || value === '1' || value === 'TRUE'
              else if (header === 'images') product.images = value
            })

            if (product.name && product.price && product.category) {
              products.push({
                name: product.name,
                description: product.description || '',
                price: product.price,
                category: product.category as any,
                brand: product.brand,
                size: product.size,
                color: product.color,
                material: product.material,
                stock: product.stock || 0,
                images: product.images ? (product.images.includes(',') ? product.images.split(',').map((url: string) => ({ url: url.trim() })) : [{ url: product.images.trim() }]) : []
              })
            }
          }

          resolve(products)
        } catch (error: any) {
          reject(new Error(`Failed to parse Excel file: ${error.message}`))
        }
      }

      reader.onerror = () => {
        reject(new Error('Failed to read Excel file'))
      }

      reader.readAsArrayBuffer(file)
    })
  }

  const handleImport = async () => {
    if (!file) {
      alert('Please select a file first')
      return
    }

    setIsImporting(true)
    setImportResult(null)

    try {
      let products: CreateProductData[] = []

      if (file.name.endsWith('.csv')) {
        const text = await file.text()
        products = parseCSV(text)
      } else if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
        products = await parseExcel(file)
      } else {
        alert('Unsupported file format. Please use CSV or Excel (.xlsx, .xls) files.')
        setIsImporting(false)
        return
      }

      if (products.length === 0) {
        alert('No valid products found in the file')
        setIsImporting(false)
        return
      }

      const result = await apiClient.importProducts(products)
      setImportResult(result.results)

      if (result.results.success > 0) {
        setTimeout(() => {
          onSuccess()
          handleClose()
        }, 2000)
      }
    } catch (error: any) {
      alert(error.message || 'Failed to import products')
    } finally {
      setIsImporting(false)
    }
  }

  const handleClose = () => {
    setFile(null)
    setImportResult(null)
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Import Products</CardTitle>
          <Button variant="ghost" size="icon" onClick={handleClose}>
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="text-sm text-gray-600 mb-4">
              Upload a CSV or Excel file to import products. The file should include the following columns:
            </p>
            <div className="bg-gray-50 p-4 rounded-lg mb-4">
              <p className="text-xs font-mono text-gray-700">
                name, description, price, category, brand, size, color, material, stock, isActive, images
              </p>
            </div>
            <p className="text-xs text-gray-500 mb-4">
              <strong>Required:</strong> name, price, category<br />
              <strong>Category values:</strong> SHIRT, PANTS, BAGS, PERFUMES<br />
              <strong>Images:</strong> Comma-separated URLs or single URL
            </p>
          </div>

          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleFileSelect}
              className="hidden"
            />
            {!file ? (
              <div>
                <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-sm text-gray-600 mb-2">
                  Click to select a file or drag and drop
                </p>
                <Button
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Select File
                </Button>
              </div>
            ) : (
              <div>
                <FileText className="h-12 w-12 text-green-500 mx-auto mb-4" />
                <p className="text-sm font-medium text-gray-900 mb-2">{file.name}</p>
                <p className="text-xs text-gray-500 mb-4">
                  {(file.size / 1024).toFixed(2)} KB
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setFile(null)
                    if (fileInputRef.current) {
                      fileInputRef.current.value = ''
                    }
                  }}
                >
                  Change File
                </Button>
              </div>
            )}
          </div>

          {importResult && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                {importResult.success > 0 && (
                  <div className="flex items-center gap-2 text-green-600">
                    <CheckCircle2 className="h-5 w-5" />
                    <span className="font-medium">{importResult.success} products imported successfully</span>
                  </div>
                )}
                {importResult.failed > 0 && (
                  <div className="flex items-center gap-2 text-red-600">
                    <AlertCircle className="h-5 w-5" />
                    <span className="font-medium">{importResult.failed} products failed</span>
                  </div>
                )}
              </div>
              {importResult.errors.length > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 max-h-48 overflow-y-auto">
                  <p className="text-sm font-medium text-red-800 mb-2">Errors:</p>
                  <ul className="text-xs text-red-700 space-y-1">
                    {importResult.errors.slice(0, 10).map((error, index) => (
                      <li key={index}>
                        Row {error.row}: {error.error}
                      </li>
                    ))}
                    {importResult.errors.length > 10 && (
                      <li className="text-red-600 italic">
                        ... and {importResult.errors.length - 10} more errors
                      </li>
                    )}
                  </ul>
                </div>
              )}
            </div>
          )}

          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={handleClose} disabled={isImporting}>
              Cancel
            </Button>
            <Button
              onClick={handleImport}
              disabled={!file || isImporting}
            >
              {isImporting ? 'Importing...' : 'Import Products'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

