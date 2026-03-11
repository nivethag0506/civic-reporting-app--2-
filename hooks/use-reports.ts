"use client"

import { useState, useEffect } from "react"
import type { Report, ReportFormData } from "@/types/report"
import { useAuth } from "@/contexts/auth-context"
import { usePWA } from "@/hooks/use-pwa"

export function useReports() {
  const { user } = useAuth()
  const { isOnline, addToQueue } = usePWA()
  const [reports, setReports] = useState<Report[]>([])

  useEffect(() => {
    // Load reports from localStorage
    const savedReports = localStorage.getItem("civicReports")
    if (savedReports) {
      setReports(JSON.parse(savedReports))
    }
  }, [])

  const saveReports = (newReports: Report[]) => {
    setReports(newReports)
    localStorage.setItem("civicReports", JSON.stringify(newReports))
  }

  const submitReport = async (
    formData: ReportFormData,
    coordinates?: { latitude: number; longitude: number },
  ): Promise<boolean> => {
    if (!user) return false

    try {
      // Convert images to base64 for localStorage
      const imagePromises = formData.images.map((file) => {
        return new Promise<string>((resolve) => {
          const reader = new FileReader()
          reader.onload = (e) => resolve(e.target?.result as string)
          reader.readAsDataURL(file)
        })
      })

      const videoPromises = (formData.videos || []).map((file) => {
        return new Promise<string>((resolve) => {
          const reader = new FileReader()
          reader.onload = (e) => resolve(e.target?.result as string)
          reader.readAsDataURL(file)
        })
      })

      const audioPromises = (formData.audioNotes || []).map((file) => {
        return new Promise<string>((resolve) => {
          const reader = new FileReader()
          reader.onload = (e) => resolve(e.target?.result as string)
          reader.readAsDataURL(file)
        })
      })

      const [imageUrls, videoUrls, audioUrls] = await Promise.all([
        Promise.all(imagePromises),
        Promise.all(videoPromises),
        Promise.all(audioPromises),
      ])

      const newReport: Report = {
        id: Date.now().toString(),
        title: formData.title,
        description: formData.description,
        category: formData.category,
        location: formData.location,
        coordinates: formData.geoLocation
          ? {
              latitude: formData.geoLocation.latitude,
              longitude: formData.geoLocation.longitude,
            }
          : coordinates,
        geoLocation: formData.geoLocation,
        images: imageUrls,
        videos: videoUrls,
        audioNotes: audioUrls,
        status: isOnline ? "New" : "Pending Sync",
        createdAt: new Date().toISOString(),
        userId: user.id,
      }

      if (!isOnline) {
        // Add to offline queue
        const queued = addToQueue(newReport)
        if (queued) {
          // Save locally with pending status
          const updatedReports = [...reports, newReport]
          saveReports(updatedReports)
          return true
        }
      } else {
        // Online submission - save normally
        const updatedReports = [...reports, newReport]
        saveReports(updatedReports)
        return true
      }

      return true
    } catch (error) {
      console.error("Error submitting report:", error)
      return false
    }
  }

  const getUserReports = () => {
    return reports.filter((report) => report.userId === user?.id)
  }

  const syncPendingReports = () => {
    if (isOnline) {
      const pendingReports = reports.filter((report) => report.status === "Pending Sync")
      pendingReports.forEach((report) => {
        // Update status to synced
        const updatedReport = { ...report, status: "New" }
        const updatedReports = reports.map((r) => (r.id === report.id ? updatedReport : r))
        saveReports(updatedReports)
      })
    }
  }

  useEffect(() => {
    if (isOnline) {
      syncPendingReports()
    }
  }, [isOnline])

  return {
    reports,
    submitReport,
    getUserReports,
    isOnline,
    syncPendingReports,
  }
}
