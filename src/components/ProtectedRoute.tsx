import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/useAuth'
import { keycloak } from '@/lib/keycloak'
import type { ReactNode } from 'react'
import { useTranslation } from "react-i18next"

interface ProtectedRouteProps {
  children: ReactNode
}

export function ProtectedRoute({ children }: Readonly<ProtectedRouteProps>) {
  const { isAuthenticated, isLoading } = useAuth()
  const { t } = useTranslation()

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
      </div>
    )
  }

  // Normally unreachable: init redirects to Keycloak when there is no session.
  // Shown when Keycloak could not be reached.
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <p className="text-muted-foreground">{t("auth.unavailable")}</p>
        <Button onClick={() => keycloak.login()}>{t("common.signIn")}</Button>
      </div>
    )
  }

  return <>{children}</>
}
