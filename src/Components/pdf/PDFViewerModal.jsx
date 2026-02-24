import React, { useState, useEffect } from 'react';
import { Modal, Button, Space, Alert, Spin, Tag } from 'antd';
import { DownloadOutlined } from '@ant-design/icons';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
import MyButton from '../Button/MyButton';

// Configure PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = import.meta.env.DEV
    ? new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()
    : '/pdf.worker.min.mjs';

// pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;


// pdfjs.GlobalWorkerOptions.workerSrc =  '/pdf.worker.min.mjs';
// pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';


// In-memory cache for PDF files
const pdfCache = new Map();

const PDFViewerModal = ({ visible, onClose, document: doc, jobId }) => {
    const [numPages, setNumPages] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [pdfUrl, setPdfUrl] = useState(null);

    // Reset all state when modal opens or closes
    useEffect(() => {
        if (visible && doc) {
            loadPDF();
        } else {
            setLoading(false);
            setError(null);
            setNumPages(null);
            setPdfUrl(null);
        }
    }, [visible, doc]);

    // Parse page reference to get start and end pages
    // Handles: "2", "7-12", "43-49", "7-12 (consolidated)", or missing (show all)
    const getPageRange = () => {
        if (!doc?.page_reference) return { start: 1, end: null };

        // Remove any parenthetical text like "(consolidated)"
        const ref = doc.page_reference.toString().replace(/\s*\(.*\)\s*/, '').trim();

        if (ref.includes('-')) {
            const [start, end] = ref.split('-').map(p => parseInt(p.trim()));
            if (!isNaN(start) && !isNaN(end)) {
                return { start, end };
            }
        }

        const page = parseInt(ref);
        if (!isNaN(page)) {
            return { start: page, end: page };
        }

        return { start: 1, end: null };
    };

    const loadPDF = async () => {
        // Determine the PDF URL to load
        // Priority: download_url > source_file based URL
        let downloadPath = null;

        if (doc?.download_url) {
            downloadPath = doc.download_url;
        } else if (doc?.source_file && jobId) {
            // Build URL from source_file and jobId
            downloadPath = `/api/files/${jobId}/${doc.source_file}`;
        }

        if (!downloadPath) {
            setError('No PDF URL available');
            return;
        }

        const cacheKey = downloadPath;

        // Check cache
        if (pdfCache.has(cacheKey)) {
            console.log('📦 Loading PDF from cache:', cacheKey);
            setPdfUrl(pdfCache.get(cacheKey));
            setLoading(true);
            return;
        }

        // Fetch PDF from server
        try {
            setLoading(true);
            setError(null);

            console.log('🌐 Fetching PDF from server:', cacheKey);
            const fullUrl = `${import.meta.env.VITE_APP_API_BASE}${downloadPath}`;

            const response = await fetch(fullUrl);

            if (!response.ok) {
                throw new Error(`Failed to fetch PDF: ${response.statusText}`);
            }

            const blob = await response.blob();
            const blobUrl = URL.createObjectURL(blob);

            // Store in cache
            pdfCache.set(cacheKey, blobUrl);
            console.log('💾 PDF cached successfully:', cacheKey);
            console.log('📊 Cache size:', pdfCache.size, 'files');

            setPdfUrl(blobUrl);
        } catch (err) {
            console.error('❌ PDF fetch error:', err);
            setError(err.message || 'Failed to load PDF');
            setLoading(false);
        }
    };

    const pageRange = getPageRange();

    const onDocumentLoadSuccess = ({ numPages: total }) => {
        console.log('✅ PDF loaded successfully. Total pages:', total);
        setNumPages(total);
        setLoading(false);
        setError(null);
    };

    const onDocumentLoadError = (error) => {
        console.error('❌ PDF render error:', error);
        setLoading(false);
        setError(error.message || 'Failed to render PDF');
    };

    const handleClose = () => {
        setLoading(false);
        setError(null);
        setNumPages(null);
        setPdfUrl(null);
        onClose();
    };

    const handleDownload = () => {
        if (pdfUrl) {
            const link = window.document.createElement('a');
            link.href = pdfUrl;
            const docType = doc?.data?.document_type || doc?.object_type || 'document';
            link.download = `${docType}_page_${doc?.page_reference}.pdf`;
            link.click();
        }
    };

    const effectiveEnd = numPages
        ? (pageRange.end ? Math.min(pageRange.end, numPages) : numPages)
        : pageRange.end;
    const isMultiPage = pageRange.end === null || pageRange.start !== pageRange.end;
    const totalPagesInRange = effectiveEnd ? effectiveEnd - pageRange.start + 1 : 0;

    return (
        <Modal
            title={
                <Space className="flex-wrap">
                    <span className="text-primary font-semibold">📄 PDF Viewer</span>
                    {doc && (
                        <span className="text-sm text-gray-500">
                            {doc.object_type || doc.data?.document_type}
                            {numPages
                                ? ` • ${totalPagesInRange} page${totalPagesInRange > 1 ? 's' : ''}`
                                : pageRange.end
                                    ? (isMultiPage ? ` • Pages ${pageRange.start}-${pageRange.end}` : ` • Page ${pageRange.start}`)
                                    : ''
                            }
                        </span>
                    )}
                </Space>
            }
            open={visible}
            onCancel={handleClose}
            width="90%"
            style={{ top: 20, maxWidth: 1400 }}
            styles={{ body: { height: 'calc(100vh - 160px)', overflowY: 'auto', padding: 12 } }}
            destroyOnClose={true}
            footer={[
                <div className='flex justify-end gap-2'>
                    <Button key="close" onClick={handleClose}>
                        Close
                    </Button>
                    <MyButton
                        onClick={handleDownload}
                        disabled={!pdfUrl}
                        className="py-[5px] bg-primary border-primary hover:bg-primary/90"
                    >
                        <DownloadOutlined />
                        <span>
                            Download PDF
                        </span>
                    </MyButton>
                </div>
            ]}
        >
            {/* Error */}
            {error && (
                <Alert
                    message="Failed to load PDF"
                    description={error}
                    type="error"
                    showIcon
                    className="mb-4 w-full"
                    closable
                    onClose={() => setError(null)}
                />
            )}

            {/* Loading */}
            {loading && !error && (
                <div className="flex items-center justify-center p-12">
                    <Spin
                        size="large"
                        tip={
                            <span className="text-primary font-medium ml-2">
                                {pdfCache.has(doc?.download_url || doc?.source_file)
                                    ? 'Rendering PDF...'
                                    : 'Downloading PDF...'}
                            </span>
                        }
                    />
                </div>
            )}

            {/* PDF Pages - Continuous Scroll */}
            {!error && pdfUrl && (
                <div className="flex flex-col items-center">
                    <Document
                        file={pdfUrl}
                        onLoadSuccess={onDocumentLoadSuccess}
                        onLoadError={onDocumentLoadError}
                        loading={<div />}
                        error={<div />}
                    >
                        {!loading && numPages && Array.from(
                            { length: totalPagesInRange },
                            (_, i) => pageRange.start + i
                        ).map(pageNum => (
                            <div key={pageNum} className="mb-4 border-2 border-gray-300 rounded-xl overflow-hidden shadow-2xl bg-gray-100">
                                <Page
                                    pageNumber={pageNum}
                                    renderTextLayer={true}
                                    renderAnnotationLayer={true}
                                    width={Math.min(window.innerWidth * 0.8, 1000)}
                                />
                            </div>
                        ))}
                    </Document>
                </div>
            )}
        </Modal>
    );
};

export default PDFViewerModal;