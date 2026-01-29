'use client';

import React, { useState } from 'react';
import { Upload, File, Loader } from 'lucide-react';

interface DocumentUploadProps {
    onUploadSuccess?: (documentId: string) => void;
}

export function DocumentUpload({ onUploadSuccess }: DocumentUploadProps) {
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [dragActive, setDragActive] = useState(false);

    const handleDrag = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') {
            setDragActive(true);
        } else if (e.type === 'dragleave') {
            setDragActive(false);
        }
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);

        const files = e.dataTransfer.files;
        if (files && files[0]) {
            uploadFile(files[0]);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (files && files[0]) {
            uploadFile(files[0]);
        }
    };

    const uploadFile = async (file: File) => {
        setIsLoading(true);
        setError('');
        setSuccess('');

        try {
            const formData = new FormData();
            formData.append('file', file);

            const response = await fetch('/api/documents', {
                method: 'POST',
                body: formData,
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Upload failed');
            }

            setSuccess(`Successfully uploaded "${file.name}" (${data.chunks} chunks)`);
            onUploadSuccess?.(data.documentId);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Upload failed');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="space-y-4">
            <div
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors cursor-pointer ${dragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-gray-400'
                    }`}
            >
                <input
                    type="file"
                    id="fileInput"
                    onChange={handleChange}
                    accept=".pdf,.txt,.md,.docx"
                    className="hidden"
                />
                <label htmlFor="fileInput" className="cursor-pointer">
                    <div className="flex justify-center mb-2">
                        {isLoading ? (
                            <Loader className="w-8 h-8 text-blue-500 animate-spin" />
                        ) : (
                            <Upload className="w-8 h-8 text-gray-400" />
                        )}
                    </div>
                    <p className="text-sm font-medium text-gray-700">
                        {isLoading ? 'Processing...' : 'Drop files here or click to upload'}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">Supported: PDF, TXT, Markdown</p>
                </label>
            </div>

            {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded text-sm text-red-700">
                    {error}
                </div>
            )}

            {success && (
                <div className="p-3 bg-green-50 border border-green-200 rounded text-sm text-green-700">
                    {success}
                </div>
            )}
        </div>
    );
}
