'use client';

import React, { useState, useEffect } from 'react';
import { DocumentUpload } from '@/components/DocumentUpload';
import { ChatInterface } from '@/components/ChatInterface';
import { BookOpen, Zap } from 'lucide-react';

export default function Home() {
  const [hasDocuments, setHasDocuments] = useState(false);
  const [documentCount, setDocumentCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchDocumentStats();
  }, []);

  const fetchDocumentStats = async () => {
    try {
      const response = await fetch('/api/documents');
      const data = await response.json();
      setDocumentCount(data.totalChunks || 0);
      setHasDocuments(data.documents.length > 0);
    } catch (error) {
      console.error('Failed to fetch document stats:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDocumentUpload = () => {
    setHasDocuments(true);
    fetchDocumentStats();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin mb-4">
            <Zap className="w-8 h-8 text-blue-600 mx-auto" />
          </div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center gap-3">
            <BookOpen className="w-8 h-8 text-blue-600" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">NotebookLM Clone</h1>
              <p className="text-sm text-gray-600">Local RAG with Ollama</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            {/* Upload Section */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Upload Documents</h2>
              <DocumentUpload onUploadSuccess={handleDocumentUpload} />
            </div>

            {/* Stats Section */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Statistics</h3>
              <div className="space-y-3">
                <div className="p-3 bg-blue-50 rounded">
                  <p className="text-sm text-gray-600">Document Chunks</p>
                  <p className="text-2xl font-bold text-blue-600">{documentCount}</p>
                </div>
                <div className="p-3 bg-green-50 rounded">
                  <p className="text-sm text-gray-600">Model</p>
                  <p className="text-sm font-semibold text-green-600">Qwen3 (Ollama)</p>
                </div>
                <div className="p-3 bg-purple-50 rounded">
                  <p className="text-sm text-gray-600">Status</p>
                  <p className="text-sm font-semibold text-purple-600">
                    {hasDocuments ? 'Ready' : 'Waiting for documents'}
                  </p>
                </div>
              </div>
            </div>

            {/* Tips Section */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Tips</h3>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>✓ Upload PDF or text documents</li>
                <li>✓ Ask questions about content</li>
                <li>✓ Get answers based on your documents</li>
                <li>✓ View source citations</li>
              </ul>
            </div>
          </div>

          {/* Chat Section */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-sm h-[600px] overflow-hidden">
              {hasDocuments ? (
                <ChatInterface />
              ) : (
                <div className="h-full flex items-center justify-center">
                  <div className="text-center space-y-4">
                    <BookOpen className="w-16 h-16 text-gray-300 mx-auto" />
                    <p className="text-lg font-medium text-gray-600">No documents uploaded yet</p>
                    <p className="text-sm text-gray-500">Upload documents to start asking questions</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t mt-8">
        <div className="max-w-7xl mx-auto px-4 py-4 text-center text-sm text-gray-600">
          <p>Powered by Next.js, Ollama, and LangChain</p>
        </div>
      </footer>
    </div>
  );
}
