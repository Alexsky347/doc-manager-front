import { Button } from '@/components/ui/button'
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/card'
import type { ImageData } from '@/types/image'
import { Edit, Trash2 } from 'lucide-react'

interface ImageCardProps {
  image: ImageData
  onEdit: (image: ImageData) => void
  onDelete: (id: string) => void
}

export function ImageCard({ image, onEdit, onDelete }: Readonly<ImageCardProps>) {
  return (
    <Card className="overflow-hidden hover:shadow-lg transition-shadow">
      <CardHeader className="p-0">
        <div className="aspect-video w-full overflow-hidden bg-muted">
          <img
            src={image.url}
            alt={image.title}
            className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
            onError={(e) => {
              e.currentTarget.src = 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=800'
            }}
          />
        </div>
      </CardHeader>
      <CardContent className="p-4">
        <CardTitle className="mb-2">{image.title}</CardTitle>
        {image.description && (
          <CardDescription className="line-clamp-2">
            {image.description}
          </CardDescription>
        )}
      </CardContent>
      <CardFooter className="p-4 pt-0 flex gap-2">
        <Button
          variant="outline"
          size="sm"
          className="flex-1"
          onClick={() => onEdit(image)}
        >
          <Edit className="mr-2 h-4 w-4" />
          Edit
        </Button>
        <Button
          variant="destructive"
          size="sm"
          className="flex-1"
          onClick={() => onDelete(image.id)}
        >
          <Trash2 className="mr-2 h-4 w-4" />
          Delete
        </Button>
      </CardFooter>
    </Card>
  )
}
