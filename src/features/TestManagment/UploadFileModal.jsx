/* eslint-disable no-unused-vars */
import { useState, useRef, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { RxCross2 } from 'react-icons/rx';
import { VscCloudUpload } from "react-icons/vsc";
import { GoCheck } from 'react-icons/go';
import { uploadImagesFiles } from '../../services/api/testService';
import { toast } from 'react-hot-toast';
import { useDispatch } from 'react-redux';
import { fetchTestList } from '../../redux/reducers/testSlice';
import { useNavigate } from 'react-router-dom';


const UploadFileModal = ({
    setUploadModal,
    testName,
    testId,
    onFinishScan,
    onSkip,
    rowData
}) => {
    const [step, setStep] = useState('select');
    const [displayedStep, setDisplayedStep] = useState('select');
    const [isExiting, setIsExiting] = useState(false);

    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef(null);
    const [selectedFiles, setSelectedFiles] = useState([]);
    const baseUrl = import.meta.env.VITE_BACKEND_URL;
    // Upload Progress States
    const [isUploading, setIsUploading] = useState(false);
    const [progress, setProgress] = useState(0);
    const [uploadedCount, setUploadedCount] = useState(0);
    const [totalFiles, setTotalFiles] = useState(0);

    const totalFilesRef = useRef(0);

    const socketRef = useRef(null);
    const [connectionId, setConnectionId] = useState(null);

    const dispatch = useDispatch();
    const navigate = useNavigate();

    const transitionToStep = (nextStep, delay = 300) => {
        if (nextStep === displayedStep) return;

        setIsExiting(true);

        setTimeout(() => {
            setStep(nextStep);
            setDisplayedStep(nextStep);
            setIsExiting(false);
        }, delay);

        if (nextStep === "complete") {
            dispatch(fetchTestList());
        }
    };

    const buildWsUrl = (baseUrl, token) => {
        if (!baseUrl) return "";

        const isSecure = baseUrl.startsWith("https") || baseUrl.includes("devtunnels.ms") || window.location.protocol === "https:";

        const cleanHost = baseUrl
            .replace(/^(https?:\/\/|wss?:\/\/)/, "")
            .replace(/\/+$/, "");

        const protocol = isSecure ? "wss" : "ws";

        return `${protocol}://${cleanHost}/ws?token=${token}`;
    };

    useEffect(() => {
        const token = localStorage.getItem('token');
        const wsUrl = buildWsUrl(baseUrl, token);

        const socket = new WebSocket(wsUrl);
        socketRef.current = socket;

        socket.onopen = () => {
            console.log('WebSocket Connected');
        };

        socket.onmessage = (event) => {
            try {
                const message = JSON.parse(event.data);
                console.log("WS Received Message:", message);

                if (message.type === 'INIT') {
                    setConnectionId(message.connectionId);
                    return;
                }

                const rawTotal = message.Total || message.totalFiles;
                if (rawTotal) {
                    const parsedTotal = parseInt(rawTotal, 10);
                    if (!isNaN(parsedTotal) && parsedTotal > 0) {
                        totalFilesRef.current = parsedTotal;
                        setTotalFiles(parsedTotal);
                    }
                }

                const isImageExtracted = message.type && (
                    message.type.includes("Image extracted successfully") ||
                    message.type.includes("Image file uploaded successfully") ||
                    message.type === "FILE_UPLOADED"
                );

                if (isImageExtracted || message.uploadedCount !== undefined) {
                    const currentUploaded = Number(message.uploadedCount) || 0;
                    const total = totalFilesRef.current;

                    setUploadedCount(currentUploaded);

                    if (total > 0) {
                        const calculatedProgress = Math.min(
                            100,
                            Math.round((currentUploaded / total) * 100)
                        );
                        setProgress(calculatedProgress);

                        if (currentUploaded >= total) {
                            setIsUploading(false);
                            setTimeout(() => {
                                transitionToStep("complete", 550);
                            }, 500);
                        }
                    }
                }

                if (message.type === 'ALL_COMPLETED') {
                    setProgress(100);
                    setIsUploading(false);
                    setTimeout(() => {
                        transitionToStep("complete", 550);
                    }, 500);
                }
            } catch (err) {
                console.error("Error parsing WS message:", err);
            }
        };

        socket.onerror = (err) => console.error('WebSocket Error:', err);

        return () => {
            if (socket) socket.close();
        };
    }, [baseUrl]);

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setSelectedFiles([file]);
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = () => {
        setIsDragging(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);

        const file = e.dataTransfer.files?.[0];
        if (!file) return;

        const isValid =
            file.name.toLowerCase().endsWith(".zip") ||
            file.name.toLowerCase().endsWith(".rar");

        if (!isValid) {
            toast.warning("Please select a ZIP or RAR file.");
            e.target.value = "";
            return;
        }

        setSelectedFiles([file]);
    };

    const startUploadProcess = async () => {
        const file = selectedFiles[0];

        if (!file) {
            toast.error("Please select a ZIP/RAR file");
            return;
        }

        try {
            transitionToStep("uploading", 500);

            setIsUploading(true);
            setProgress(0);
            setUploadedCount(0);
            setTotalFiles(0);
            totalFilesRef.current = 0;

            const formData = new FormData();
            formData.append("files", file);

            if (connectionId) {
                formData.append("connectionId", connectionId);
            }

            const response = await uploadImagesFiles({ testName, formData });
            console.log("Archive upload response:", response);

        } catch (error) {
            console.error("Upload process failed:", error);

            setIsUploading(false);
            setProgress(0);
            setUploadedCount(0);
            totalFilesRef.current = 0;

            toast.error("Failed to upload ZIP/RAR file.");
        }
    };

    const handleNavigate = () => {
        if (onFinishScan) onFinishScan(); else setUploadModal(false);
        navigate(`/app/omr-dashboard?tstId=${testId}&tstName=${testName}&tId=${rowData?.templateId}&timgs=${rowData.totalImages}`);
    };

    const modalContent = (
        <div className="fixed inset-0 w-full h-full flex items-center justify-center p-3 bg-black/40 z-999 font-['Outfit',sans-serif]">
            <style>
                {`
                    @keyframes spin {
                        0% { transform: rotate(0deg); }
                        100% { transform: rotate(360deg); }
                    }
                    .custom-spinner {
                        animation: spin 1.2s linear infinite;
                    }

                    @keyframes modalStepEnter {
                        0% { opacity: 0; transform: scale(0.92) translateY(-18px); }
                        100% { opacity: 1; transform: scale(1) translateY(0); }
                    }

                    @keyframes modalStepExit {
                        0% { opacity: 1; transform: scale(1) translateY(0); }
                        100% { opacity: 0; transform: scale(0.92) translateY(-18px); }
                    }

                    .step-enter { animation: modalStepEnter 0.6s ease-out forwards; }
                    .step-exit { animation: modalStepExit 0.5s ease-in forwards; }
                `}
            </style>

            <div className={`bg-white border-0 shadow-2xl p-6 relative max-w-100 w-full rounded-[15px] ${isExiting ? 'step-exit' : 'step-enter'}`}>

                {/* STEP 1: SELECT / DROP FILES */}
                {displayedStep === 'select' && (
                    <div className='py-5'>
                        <button
                            type="button"
                            onClick={() => setUploadModal(false)}
                            className="absolute top-4.5 right-5 text-red-500 p-0 bg-transparent border-none cursor-pointer no-underline"
                            aria-label="Close"
                        >
                            <RxCross2 size={22} color="#FA1313" />
                        </button>

                        <div className="text-center mb-3 pt-1">
                            <h5 className="text-gray-900 mb-1 text-[1.25rem] tracking-normal" style={{ fontWeight: "600" }}>
                                TEST Created Successfully
                            </h5>
                            <p className="text-gray-500 text-sm mb-0">
                                Your new test has been registered in the system.
                            </p>
                        </div>

                        <div className="bg-gray-50 rounded-lg border border-gray-200 p-3 mb-3">
                            <div className="flex justify-between items-center mb-1 text-sm text-gray-500">
                                <span>Test Name:</span>
                                <strong className="text-gray-600 font-semibold">{testName}</strong>
                            </div>
                            <div className="flex justify-between items-center text-sm text-gray-500">
                                <span>Test Id:</span>
                                <strong className="text-gray-600 font-semibold">{testId}</strong>
                            </div>
                        </div>

                        <hr className="my-3 border-gray-100" />

                        <div className="text-center mb-3">
                            <h6 className="font-semibold text-gray-900 mb-1 text-[1.15rem]">
                                Upload Files
                            </h6>
                            <p className="text-gray-500 text-sm mb-0">
                                Upload your images or zip archives to continue.
                            </p>
                        </div>

                        <div
                            className={`rounded-lg p-4 text-center ${isDragging ? 'bg-gray-100' : 'bg-[#F8FAFC]'}`}
                            style={{
                                border: `2px dashed ${isDragging ? '#3969FE' : '#cbd5e1'}`,
                                cursor: 'pointer',
                                transition: 'all 0.2s ease-in-out'
                            }}
                            onDragOver={handleDragOver}
                            onDragLeave={handleDragLeave}
                            onDrop={handleDrop}
                            onClick={() => fileInputRef.current && fileInputRef.current.click()}
                        >
                            <input
                                type="file"
                                ref={fileInputRef}
                                onChange={handleFileChange}
                                className="hidden"
                                accept=".zip,.rar"
                            />

                            <div className="mb-2 flex justify-center">
                                <VscCloudUpload color="#3969FE" size={54} />
                            </div>

                            <p className="font-bold text-gray-800/80 text-sm mb-0">
                                {selectedFiles.length > 0
                                    ? selectedFiles[0].name
                                    : 'Drag & drop ZIP or RAR file here'}
                            </p>
                            <p className="text-gray-500 text-sm mb-0 mt-1 text-[13px]">
                                {selectedFiles.length > 0
                                    ? 'Ready to upload archive'
                                    : 'or browse ZIP / RAR file'}
                            </p>
                        </div>

                        <p className="text-center text-gray-500 text-sm mt-2 mb-4">
                            Supports: ZIP, RAR
                        </p>

                        <div className="flex justify-end items-center">
                            <button
                                type="button"
                                onClick={() => setUploadModal(false)}
                                className="bg-gray-100 text-gray-600 mr-2 px-4 py-2 border-none cursor-pointer rounded-[7px] text-sm hover:bg-gray-200 duration-300 ease-in">
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={startUploadProcess}
                                className="text-white tracking-wide px-4 py-2 rounded-[7px] text-sm cursor-pointer border-none"
                                style={{ background: 'linear-gradient(to left, #3969FE, #1047D5)' }}>
                                Continue To Upload
                            </button>
                        </div>
                    </div>
                )}

                {/* STEP 2: PROCESSING / UPLOADING */}
                {displayedStep === 'uploading' && (
                    <div className="py-2">
                        <div className="mb-4">
                            <span className="inline-flex items-center rounded-full bg-gray-50 text-blue-600 border border-gray-200 px-3 py-2 text-[14px] font-medium tracking-[0.7px]">
                                <span className="bg-blue-600 rounded-full mr-2 w-2 h-2 inline-block"></span>
                                Uploading
                            </span>
                        </div>

                        <div className="flex justify-center items-center my-4 py-2">
                            <div className="relative flex justify-center items-center w-[110px] h-[110px]">
                                <div className="absolute inset-0 rounded-full bg-[#EEF2FF]"></div>

                                <svg className="custom-spinner absolute inset-0 w-full h-full" viewBox="0 0 100 100">
                                    <circle
                                        cx="50"
                                        cy="50"
                                        r="42"
                                        fill="none"
                                        stroke="#3b82f6"
                                        strokeWidth="8"
                                        strokeDasharray="70 200"
                                        strokeLinecap="round"
                                    />
                                </svg>

                                <div className="bg-white rounded-full shadow-sm w-[82px] h-[82px]"></div>
                            </div>
                        </div>

                        <div className="text-center my-4">
                            <h5 className="font-bold text-gray-900 mb-1 text-[1.45rem]">
                                Processing your files...
                            </h5>
                            <p className="text-gray-500 mb-0 text-[15px]">
                                This may take a moment
                            </p>
                        </div>

                        <div className="mt-4 pt-2">
                            <div className="w-full h-2 bg-[#eef2ff] rounded-full overflow-hidden">
                                <div
                                    className="bg-blue-600 h-full rounded-full"
                                    style={{
                                        width: `${progress}%`,
                                        transition: 'width 0.3s ease'
                                    }}
                                ></div>
                            </div>

                            <div className="flex justify-between items-center mt-2 text-sm">
                                <strong className="text-gray-900">{progress}%</strong>
                                <span className="text-gray-500">
                                    {totalFiles > 0
                                        ? `Uploading ${uploadedCount} of ${totalFiles} files`
                                        : <span className='text-red-500'>Extracting & counting files...</span>}
                                </span>
                            </div>
                        </div>
                    </div>
                )}

                {/* STEP 3: UPLOAD COMPLETE */}
                {displayedStep === 'complete' && (
                    <div className="py-2">
                        <div className="flex justify-between items-center mb-3">
                            <span className="inline-flex items-center rounded-full bg-gray-50 text-green-600 border border-gray-200 px-3 py-2 text-[14px] font-semibold tracking-[0.5px]">
                                <span className="bg-green-600 rounded-full mr-2 w-2 h-2 inline-block"></span>
                                Upload Complete
                            </span>

                            <button
                                type="button"
                                onClick={() => setUploadModal(false)}
                                className="border border-gray-200 rounded-full flex items-center justify-center text-gray-500 p-0 bg-transparent cursor-pointer w-8 h-8"
                                aria-label="Close"
                            >
                                <RxCross2 size={18} />
                            </button>
                        </div>

                        <div className="flex justify-center items-center my-4 relative">
                            <div className="absolute -left-2.5 top-25 flex gap-1.5">
                                <span className="bg-green-600 rounded-full w-1.75 h-1.75 inline-block"></span>
                                <span className="bg-blue-600 rounded-full w-1.75 h-1.75 inline-block"></span>
                                <span className="bg-amber-500 rounded-full w-1.75 h-1.75 inline-block"></span>
                            </div>

                            <div
                                className="bg-green-600 rounded-full flex items-center justify-center shadow-lg"
                                style={{
                                    width: '105px',
                                    height: '105px',
                                    boxShadow: '0px 10px 25px rgba(34, 197, 94, 0.4)'
                                }}
                            >
                                <GoCheck size={58} color="#ffffff" />
                            </div>

                            <div className="absolute right-17.5 -top-3.75 flex gap-1.5">
                                <span className="bg-green-600 rounded-full w-1.75 h-1.75 inline-block"></span>
                                <span className="bg-blue-600 rounded-full w-1.75 h-1.75 inline-block"></span>
                                <span className="bg-amber-500 rounded-full w-1.75 h-1.75 inline-block"></span>
                            </div>
                        </div>

                        <div className="text-center my-3">
                            <h5 className="font-bold text-gray-900 mb-1 text-[1.45rem] tracking-[0.5px]">
                                Files uploaded successfully
                            </h5>
                            <p className="text-gray-500 mb-0 text-[15px] tracking-[0.5px]">
                                {totalFiles || uploadedCount || 1} files have been processed successfully
                            </p>
                        </div>

                        <div className="flex justify-between items-center mt-4 pt-3 gap-3">
                            <button
                                type="button"
                                className="flex-1 border border-gray-300 text-gray-700 bg-white py-2.5 rounded-[12px] text-[15px] font-medium tracking-[0.5px] cursor-pointer"
                                onClick={() => { if (onSkip) onSkip(); else setUploadModal(false); }}>
                                Skip &gt;&gt;
                            </button>

                            <button
                                type="button"
                                className="flex-1 text-white py-2.5 shadow-sm font-medium tracking-[0.5px] rounded-[12px] text-[15px] bg-blue-600 border border-blue-600 cursor-pointer"
                                style={{ boxShadow: '0px 4px 14px rgba(59, 130, 246, 0.35)' }}
                                onClick={handleNavigate}>
                                Start Scan
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );

    return ReactDOM.createPortal(modalContent, document.body);
};

export default UploadFileModal;