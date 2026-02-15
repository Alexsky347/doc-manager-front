import { Button } from '@/components/ui/button'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { isValidUrl, sanitizeInput } from '@/lib/security'
import type { ImageData } from '@/types/image'
import { useEffect, useState } from 'react'

interface ImageDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  image: ImageData | null
  onSave: (data: Omit<ImageData, 'id'>) => void
  isLoading?: boolean
}

export function ImageDialog({ open, onOpenChange, image, onSave, isLoading }: Readonly<ImageDialogProps>) {
  const [formData, setFormData] = useState({
    url: image?.url || '',
    title: image?.title || '',
    description: image?.description || ''
  })

  useEffect(() => {
    if (open) {
      setFormData({
        url: image?.url || '',
        title: image?.title || '',
        description: image?.description || ''
      })
    }
  }, [image, open])

  const handleSubmit = (e: React.SubmitEvent) => {
    e.preventDefault()
    
    // Sanitize inputs to prevent XSS attacks
    const sanitizedData = {
      url: formData.url.trim(),
      title: sanitizeInput(formData.title.trim()),
      description: sanitizeInput(formData.description.trim()),
    }
    
    // Validate URL
    if (!isValidUrl(sanitizedData.url)) {
      alert('Please enter a valid HTTP or HTTPS URL')
      return
    }
    
    onSave(sanitizedData)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[525px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{image ? 'Edit Image' : 'Add New Image'}</DialogTitle>
            <DialogDescription>
              {image ? 'Update the image details below.' : 'Enter the details for your new image.'}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="url">Image URL *</Label>
              <Input
                id="url"
                type="url"
                placeholder="https://example.com/image.jpg"
                value={formData.url}
                onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="title">Title *</Label>
              <Input
                id="title"
                placeholder="Enter image title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Enter image description (optional)"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
