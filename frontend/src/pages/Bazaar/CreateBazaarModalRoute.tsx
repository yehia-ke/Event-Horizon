import React from 'react'
import { useNavigate } from 'react-router-dom'
import CreateBazaarModal from './CreateBazaarModal'

export default function CreateBazaarModalRoute() {
  const navigate = useNavigate()
  const handleClose = React.useCallback(() => {
    navigate(-1)
  }, [navigate])

  const handleSuccess = React.useCallback(() => {
    // Optionally refresh listing or navigate to events; for now just close
  }, [])

  return (
    <CreateBazaarModal open={true} onClose={handleClose} onSuccess={handleSuccess} />
  )
}
