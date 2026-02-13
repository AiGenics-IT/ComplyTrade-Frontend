import React, { useState, useEffect } from 'react';
import { Modal, Button, Space, Alert, Spin, Tag } from 'antd';
import { DownloadOutlined, LeftOutlined, RightOutlined } from '@ant-design/icons';
import { Document, Page, pdfjs } from 'react-pdf';
// import pdfjsWorker from "pdfjs-dist/build/pdf.worker.min.mjs";
// import pdfWorker from "pdfjs-dist/build/pdf.worker.min.js?url";

import pdfWorker from 'pdfjs-dist/build/pdf.worker.entry';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';


pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.entry.js',
  import.meta.url
).toString();

// pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker;
// pdfjs.GlobalWorkerOptions.workerSrc = "/assets/pdf.worker.min.js";
// Configure PDF.js worker
// pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    //     'pdfjs-dist/build/pdf.worker.min.mjs',
    //     import.meta.url,
    // ).toString();
    

    // pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    // 'pdfjs-dist/build/pdf.worker.min.mjs',
    //     import.meta.url,
    // ).toString();


    // In-memory cache for PDF files
const pdfCache = new Map();

const PDFViewerModal = ({ visible, onClose, document: doc, jobId }) => {
    const [numPages, setNumPages] = useState(null);
    const [currentPage, setCurrentPage] = useState(1);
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
            setCurrentPage(1);
            setPdfUrl(null);
        }
    }, [visible, doc]);

    // Parse page reference to get start and end pages
    // Handles: "2", "7-12", "43-49", "7-12 (consolidated)"
    const getPageRange = () => {
        if (!doc?.page_reference) return { start: 1, end: 1 };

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

        return { start: 1, end: 1 };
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
            const pageRange = getPageRange();
            setCurrentPage(pageRange.start);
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
            const pageRange = getPageRange();
            setCurrentPage(pageRange.start);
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
        // Ensure page range is within bounds
        const range = getPageRange();
        const startPage = Math.min(range.start, total);
        setCurrentPage(startPage);
        setLoading(false);
        setError(null);
    };

    const onDocumentLoadError = (error) => {
        console.error('❌ PDF render error:', error);
        setLoading(false);
        setError(error.message || 'Failed to render PDF');
    };

    const changePage = (offset) => {
        setCurrentPage(prevPage => {
            const newPage = prevPage + offset;
            const maxPage = numPages ? Math.min(pageRange.end, numPages) : pageRange.end;
            return Math.min(Math.max(newPage, pageRange.start), maxPage);
        });
    };

    const handleClose = () => {
        setLoading(false);
        setError(null);
        setNumPages(null);
        setCurrentPage(1);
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

    const effectiveEnd = numPages ? Math.min(pageRange.end, numPages) : pageRange.end;
    const isFirstPage = currentPage <= pageRange.start;
    const isLastPage = currentPage >= effectiveEnd;
    const isMultiPage = pageRange.start !== pageRange.end;

    return (
        <Modal
            title={
                <Space className="flex-wrap">
                    <span className="text-primary font-semibold">📄 PDF Viewer</span>
                    {doc && (
                        <span className="text-sm text-gray-500">
                            {doc.object_type || doc.data?.document_type} • Pages {pageRange.start}
                            {isMultiPage && `-${pageRange.end}`}
                            {numPages && ` • Viewing ${currentPage} of ${effectiveEnd}`}
                        </span>
                    )}
                </Space>
            }
            open={visible}
            onCancel={handleClose}
            width="90%"
            style={{ top: 20, maxWidth: 1400 }}
            destroyOnClose={true}
            footer={[
                <Button key="close" onClick={handleClose}>
                    Close
                </Button>,
                <Button
                    key="download"
                    type="primary"
                    icon={<DownloadOutlined />}
                    onClick={handleDownload}
                    disabled={!pdfUrl}
                    className="bg-primary border-primary hover:bg-primary/90"
                >
                    Download PDF
                </Button>,
            ]}
        >
            <div className="flex flex-col items-center">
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

                {/* PDF Container */}
                <div className="border-2 border-gray-300 rounded-xl overflow-hidden shadow-2xl bg-gray-100 w-full flex justify-center">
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

                    {!error && pdfUrl && (
                        <Document
                            file={pdfUrl}
                            onLoadSuccess={onDocumentLoadSuccess}
                            onLoadError={onDocumentLoadError}
                            loading={<div />}
                            error={<div />}
                        >
                            {!loading && numPages && (
                                <Page
                                    pageNumber={currentPage}
                                    renderTextLayer={true}
                                    renderAnnotationLayer={true}
                                    width={Math.min(window.innerWidth * 0.8, 1000)}
                                    className="shadow-inner"
                                />
                            )}
                        </Document>
                    )}
                </div>

                {/* Page Navigation */}
                {!loading && !error && isMultiPage && numPages && (
                    <div className="mt-6 flex items-center gap-4">
                        <Button
                            icon={<LeftOutlined />}
                            onClick={() => changePage(-1)}
                            disabled={isFirstPage}
                            size="large"
                            className="font-medium"
                        >
                            Previous
                        </Button>

                        <div className="px-6 py-3 bg-gradient-to-r from-primary to-primary/80 rounded-lg text-textPrimary font-bold text-lg shadow-md">
                            Page {currentPage} of {effectiveEnd}
                        </div>

                        <Button
                            icon={<RightOutlined />}
                            onClick={() => changePage(1)}
                            disabled={isLastPage}
                            iconPosition="end"
                            size="large"
                            className="font-medium"
                        >
                            Next
                        </Button>
                    </div>
                )}
            </div>
        </Modal>
    );
};

export default PDFViewerModal;




// import React, { useState, useEffect } from 'react';
// import { Modal, Button, Space, Alert, Spin, Tag } from 'antd';
// import { DownloadOutlined, LeftOutlined, RightOutlined } from '@ant-design/icons';
// import { Document, Page, pdfjs } from 'react-pdf';
// import 'react-pdf/dist/Page/AnnotationLayer.css';
// import 'react-pdf/dist/Page/TextLayer.css';

// // Configure PDF.js worker
// pdfjs.GlobalWorkerOptions.workerSrc = new URL(
//     'pdfjs-dist/build/pdf.worker.min.mjs',
//     import.meta.url,
// ).toString();

// // In-memory cache for PDF files
// const pdfCache = new Map();

// const PDFViewerModal = ({ visible, onClose, document, jobId }) => {
//     const [numPages, setNumPages] = useState(null);
//     const [currentPage, setCurrentPage] = useState(1);
//     const [loading, setLoading] = useState(false);
//     const [error, setError] = useState(null);
//     const [pdfUrl, setPdfUrl] = useState(null);

//     // Reset all state when modal opens or closes
//     useEffect(() => {
//         if (visible && document) {
//             loadPDF();
//         } else {
//             // Clear state when modal closes
//             setLoading(false);
//             setError(null);
//             setNumPages(null);
//             setCurrentPage(1);
//             setPdfUrl(null);
//         }
//     }, [visible, document]);

//     const loadPDF = async () => {
//         if (!document?.download_url) {
//             setError('No PDF URL available');
//             return;
//         }

//         const cacheKey = document.download_url;

//         // Check if PDF is already in cache
//         if (pdfCache.has(cacheKey)) {
//             console.log('📦 Loading PDF from cache:', cacheKey);
//             setPdfUrl(pdfCache.get(cacheKey));
//             setLoading(true);
//             const pageRange = getPageRange();
//             setCurrentPage(pageRange.start);
//             return;
//         }

//         // Fetch PDF from server
//         try {
//             setLoading(true);
//             setError(null);
            
//             console.log('🌐 Fetching PDF from server:', cacheKey);
//             const fullUrl = `${import.meta.env.VITE_APP_API_BASE}${document.download_url}`;
            
//             const response = await fetch(fullUrl);
            
//             if (!response.ok) {
//                 throw new Error(`Failed to fetch PDF: ${response.statusText}`);
//             }

//             const blob = await response.blob();
//             const blobUrl = URL.createObjectURL(blob);
            
//             // Store in cache
//             pdfCache.set(cacheKey, blobUrl);
//             console.log('💾 PDF cached successfully:', cacheKey);
//             console.log('📊 Cache size:', pdfCache.size, 'files');
            
//             setPdfUrl(blobUrl);
//             const pageRange = getPageRange();
//             setCurrentPage(pageRange.start);
            
//         } catch (err) {
//             console.error('❌ PDF fetch error:', err);
//             setError(err.message || 'Failed to load PDF');
//             setLoading(false);
//         }
//     };

//     // Parse page reference to get start and end pages
//     const getPageRange = () => {
//         if (!document?.page_reference) return { start: 1, end: 1 };

//         const ref = document.page_reference.toString();
        
//         if (ref.includes('-')) {
//             // Range like "43-49"
//             const [start, end] = ref.split('-').map(p => parseInt(p.trim()));
//             return { start, end };
//         } else {
//             // Single page like "28"
//             const page = parseInt(ref);
//             return { start: page, end: page };
//         }
//     };

//     const pageRange = getPageRange();

//     const onDocumentLoadSuccess = ({ numPages }) => {
//         console.log('✅ PDF loaded successfully. Total pages:', numPages);
//         setNumPages(numPages);
//         setCurrentPage(pageRange.start);
//         setLoading(false);
//         setError(null);
//     };

//     const onDocumentLoadError = (error) => {
//         console.error('❌ PDF render error:', error);
//         setLoading(false);
//         setError(error.message || 'Failed to render PDF');
//     };

//     const changePage = (offset) => {
//         setCurrentPage(prevPage => {
//             const newPage = prevPage + offset;
//             return Math.min(Math.max(newPage, pageRange.start), pageRange.end);
//         });
//     };

//     const handleClose = () => {
//         // Reset state before closing
//         setLoading(false);
//         setError(null);
//         setNumPages(null);
//         setCurrentPage(1);
//         setPdfUrl(null);
//         onClose();
//     };

//     const handleDownload = () => {
//         if (pdfUrl) {
//             const link = window.document.createElement('a');
//             link.href = pdfUrl;
//             link.download = `${document?.document_type || 'document'}_page_${document?.page_reference}.pdf`;
//             link.click();
//         }
//     };

//     const isFirstPage = currentPage === pageRange.start;
//     const isLastPage = currentPage === pageRange.end;

//     return (
//         <Modal
//             title={
//                 <Space className="flex-wrap">
//                     <span className="text-primary font-semibold">📄 PDF Viewer</span>
//                     {document && (
//                         <span className="text-sm text-gray-500">
//                             {document.document_type} • Pages {pageRange.start}
//                             {pageRange.start !== pageRange.end && `-${pageRange.end}`}
//                             {numPages && ` • Viewing ${currentPage} of ${pageRange.end}`}
//                         </span>
//                     )}
//                 </Space>
//             }
//             open={visible}
//             onCancel={handleClose}
//             width="90%"
//             style={{ top: 20, maxWidth: 1400 }}
//             destroyOnClose={true}
//             footer={[
//                 <Button key="close" onClick={handleClose}>
//                     Close
//                 </Button>,
//                 <Button
//                     key="download"
//                     type="primary"
//                     icon={<DownloadOutlined />}
//                     onClick={handleDownload}
//                     disabled={!pdfUrl}
//                     className="bg-primary border-primary hover:bg-primary/90"
//                 >
//                     Download PDF
//                 </Button>,
//             ]}
//         >
//             <div className="flex flex-col items-center">
//                 {/* Show error if exists */}
//                 {error && (
//                     <Alert
//                         message="Failed to load PDF"
//                         description={error}
//                         type="error"
//                         showIcon
//                         className="mb-4 w-full"
//                         closable
//                         onClose={() => setError(null)}
//                     />
//                 )}

//                 {/* Cache Info Badge */}
//                 {/* {pdfCache.has(document?.download_url) && !loading && !error && (
//                     <div className="mb-3 self-start">
//                         <Tag className="bg-green-100 text-green-700 border-green-300 font-medium">
//                             📦 Loaded from cache • {pdfCache.size} file(s) cached
//                         </Tag>
//                     </div>
//                 )} */}

//                 {/* PDF Container */}
//                 <div className="border-2 border-gray-300 rounded-xl overflow-hidden shadow-2xl bg-gray-100 w-full flex justify-center">
//                     {loading && !error && (
//                         <div className="flex items-center justify-center p-12">
//                             <Spin size="large" tip={
//                                 <span className="text-primary font-medium ml-2">
//                                     {pdfCache.has(document?.download_url) ? 'Rendering PDF...' : 'Downloading PDF...'}
//                                 </span>
//                             } />
//                         </div>
//                     )}

//                     {!error && pdfUrl && (
//                         <Document
//                             file={pdfUrl}
//                             onLoadSuccess={onDocumentLoadSuccess}
//                             onLoadError={onDocumentLoadError}
//                             loading={<div />}
//                             error={<div />}
//                         >
//                             {!loading && numPages && (
//                                 <Page
//                                     pageNumber={currentPage}
//                                     renderTextLayer={true}
//                                     renderAnnotationLayer={true}
//                                     width={Math.min(window.innerWidth * 0.8, 1000)}
//                                     className="shadow-inner"
//                                 />
//                             )}
//                         </Document>
//                     )}
//                 </div>

//                 {/* Page Navigation */}
//                 {!loading && !error && pageRange.start !== pageRange.end && numPages && (
//                     <div className="mt-6 flex items-center gap-4">
//                         <Button
//                             icon={<LeftOutlined />}
//                             onClick={() => changePage(-1)}
//                             disabled={isFirstPage}
//                             size="large"
//                             className="font-medium"
//                         >
//                             Previous
//                         </Button>
                        
//                         <div className="px-6 py-3 bg-gradient-to-r from-primary to-primary/80 rounded-lg text-textPrimary font-bold text-lg shadow-md">
//                             Page {currentPage} of {pageRange.end}
//                         </div>
                        
//                         <Button
//                             icon={<RightOutlined />}
//                             onClick={() => changePage(1)}
//                             disabled={isLastPage}
//                             iconPosition="end"
//                             size="large"
//                             className="font-medium"
//                         >
//                             Next
//                         </Button>
//                     </div>
//                 )}
//             </div>
//         </Modal>
//     );
// };

// export default PDFViewerModal;