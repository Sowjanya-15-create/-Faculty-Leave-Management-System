import React from 'react';
import Modal from './Modal';
import { FileText, Download, ExternalLink } from 'lucide-react';
import { api } from '../services/api';

export default function DocumentViewerModal({ isOpen, onClose, documentPath, leaveType, facultyName }) {
  if (!isOpen || !documentPath) return null;

  const docUrl = api.getDocumentUrl(documentPath);
  const isImage = /\.(jpg|jpeg|png|webp)$/i.test(documentPath);
  const isPdf = /\.pdf$/i.test(documentPath);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Supporting Document - ${leaveType || 'Leave Application'}`}
      maxWidth="750px"
      footer={
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <a
            href={docUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary"
            download
          >
            <Download size={16} /> Download File
          </a>
          <button onClick={onClose} className="btn btn-primary">
            Close
          </button>
        </div>
      }
    >
      <div style={{ textAlign: 'center', padding: '0.5rem 0' }}>
        <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
          Document submitted by <strong>{facultyName || 'Faculty Member'}</strong>
        </p>

        {isImage ? (
          <div style={{ maxHeight: '500px', overflowY: 'auto', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
            <img
              src={docUrl}
              alt="Supporting Document Preview"
              style={{ maxWidth: '100%', height: 'auto', display: 'block', margin: '0 auto' }}
            />
          </div>
        ) : isPdf ? (
          <div style={{ height: '450px', border: '1px solid var(--border-color)', borderRadius: '8px', overflow: 'hidden' }}>
            <iframe
              src={docUrl}
              title="PDF Viewer"
              width="100%"
              height="100%"
              style={{ border: 'none' }}
            />
          </div>
        ) : (
          <div
            style={{
              padding: '2.5rem',
              backgroundColor: 'var(--bg-surface-secondary)',
              borderRadius: '8px',
              border: '1px dashed var(--border-color)',
            }}
          >
            <FileText size={48} style={{ color: 'var(--primary)', margin: '0 auto 1rem' }} />
            <h4 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.5rem' }}>Attached Document</h4>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
              Filename: <code>{documentPath}</code>
            </p>
            <a
              href={docUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary"
            >
              <ExternalLink size={16} /> Open Document in New Tab
            </a>
          </div>
        )}
      </div>
    </Modal>
  );
}
