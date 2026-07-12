'use client'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

type Doc = { id: string; file_name: string; file_url: string; doc_type: string; uploaded_at: string }

export default function VehicleDocumentsPage() {
  const { id } = useParams<{ id: string }>()
  const supabase = createClient()
  const [docs, setDocs] = useState<Doc[]>([])
  const [docType, setDocType] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)

  async function load() {
    const { data } = await supabase.from('vehicle_documents').select('*').eq('vehicle_id', id).order('uploaded_at', { ascending: false })
    setDocs(data || [])
  }
  useEffect(() => { load() }, [id])

  async function upload() {
    if (!file) return
    setUploading(true)
    const path = `${id}/${Date.now()}_${file.name}`
    const { error: uploadError } = await supabase.storage.from('vehicle-docs').upload(path, file)
    if (uploadError) { alert(uploadError.message); setUploading(false); return }

    const { data: urlData } = supabase.storage.from('vehicle-docs').getPublicUrl(path)
    await supabase.from('vehicle_documents').insert({
      vehicle_id: id, file_name: file.name, file_url: urlData.publicUrl, doc_type: docType || 'General',
    })
    setFile(null)
    setDocType('')
    setUploading(false)
    load()
  }

  async function deleteDoc(docId: string) {
    if (!confirm('Delete this document?')) return
    await supabase.from('vehicle_documents').delete().eq('id', docId)
    load()
  }

  return (
    <div>
      <h1 className="text-xl font-bold mb-4">Vehicle Documents</h1>
      <div className="border border-gray-800 p-4 rounded mb-6 space-y-3">
        <Input placeholder="Document type (Insurance, RC, Permit...)" value={docType} onChange={e => setDocType(e.target.value)} />
        <input type="file" onChange={e => setFile(e.target.files?.[0] || null)} className="text-sm" />
        <Button onClick={upload} disabled={!file || uploading}>{uploading ? 'Uploading...' : 'Upload'}</Button>
      </div>

      <div className="space-y-2">
        {docs.map(d => (
          <div key={d.id} className="flex justify-between items-center border border-gray-800 p-3 rounded">
            <div>
              <a href={d.file_url} target="_blank" className="text-blue-400 underline text-sm">{d.file_name}</a>
              <p className="text-xs text-gray-400">{d.doc_type} · {new Date(d.uploaded_at).toLocaleDateString()}</p>
            </div>
            <Button size="sm" variant="destructive" onClick={() => deleteDoc(d.id)}>Delete</Button>
          </div>
        ))}
      </div>
    </div>
  )
}
