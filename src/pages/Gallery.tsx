import { DeleteDialog } from '@/components/DeleteDialog'
import { ImageCard } from '@/components/ImageCard'
import { ImageDialog } from '@/components/ImageDialog'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/AuthContext'
import { imageApi } from '@/services/imageService'
import type { ImageData } from '@/types/image'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { LogOut, Plus } from 'lucide-react'
import { useState } from 'react'

export default function Gallery() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingImage, setEditingImage] = useState<ImageData | null>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deletingImageId, setDeletingImageId] = useState<string | null>(null)
  const queryClient = useQueryClient()
  const { logout } = useAuth()

  const { data: images = [], isLoading } = useQuery({
    queryKey: ['images'],
    queryFn: imageApi.getImages
  })

  const addMutation = useMutation({
    mutationFn: imageApi.addImage,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['images'] })
      setDialogOpen(false)
    }
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<ImageData> }) =>
      imageApi.updateImage(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['images'] })
      setDialogOpen(false)
      setEditingImage(null)
    }
  })

  const deleteMutation = useMutation({
    mutationFn: imageApi.deleteImage,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['images'] })
      setDeleteDialogOpen(false)
      setDeletingImageId(null)
    }
  })

  const handleAdd = () => {
    setEditingImage(null)
    setDialogOpen(true)
  }

  const handleEdit = (image: ImageData) => {
    setEditingImage(image)
    setDialogOpen(true)
  }

  const handleDelete = (id: string) => {
    setDeletingImageId(id)
    setDeleteDialogOpen(true)
  }

  const handleConfirmDelete = () => {
    if (deletingImageId) {
      deleteMutation.mutate(deletingImageId)
    }
  }

  const handleSave = (data: Omit<ImageData, 'id'>) => {
    if (editingImage) {
      updateMutation.mutate({ id: editingImage.id, updates: data })
    } else {
      addMutation.mutate(data)
    }
  }

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-96 bg-muted animate-pulse rounded-lg" />
          ))}
        </div>
      )
    }

    if (images.length === 0) {
      return (
        <div className="text-center py-20">
          <p className="text-muted-foreground text-lg mb-4">No images yet</p>
          <Button onClick={handleAdd}>
            <Plus className="mr-2 h-5 w-5" />
            Add Your First Image
          </Button>
        </div>
      )
    }

    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {images.map(image => (
          <ImageCard
            key={image.id}
            image={image}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        ))}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold mb-2">Image Gallery</h1>
            <p className="text-muted-foreground">Manage your image collection</p>
          </div>
          <div className="flex gap-2">
            <Button onClick={handleAdd} size="lg">
              <Plus className="mr-2 h-5 w-5" />
              Add Image
            </Button>
            <Button onClick={logout} size="lg" variant="outline">
              <LogOut className="mr-2 h-5 w-5" />
              Logout
            </Button>
          </div>
        </div>

        {renderContent()}
      </div>

      <ImageDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        image={editingImage}
        onSave={handleSave}
        isLoading={addMutation.isPending || updateMutation.isPending}
      />

      <DeleteDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={handleConfirmDelete}
        isLoading={deleteMutation.isPending}
      />
    </div>
  )
}
