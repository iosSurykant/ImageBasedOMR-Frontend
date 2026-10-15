// config/ApiConfig.js

import getBaseUrl from "services/BackendApi";

const initializeUrls = async () => {
  const baseUrl = await getBaseUrl();
  console.log(baseUrl);
  return {
    // User Related
    CREATE_USER: `${baseUrl}api/userAuth/SignUp`,
    CREATE_USER_WITH_OTP: `${baseUrl}api/userAuth/SignUpMob`,
    OTP_VERIFY: `${baseUrl}api/userAuth/Verify`,
    LOGIN_VIA_OTP: `${baseUrl}api/userAuth/ForgetRequest`,
    UPDATE_USER: `${baseUrl}api/userAuth/Update`,
    GET_USERS: `${baseUrl}api/userAuth/GetList`,
    DELETE_USER: `${baseUrl}api/userAuth/DeleteEmp`,
    LOG_OUT: `${baseUrl}api/userAuth/DeviceLogOut`,
    REFERESH_TOKEN: `${baseUrl}api/userAuth/RefreshToken`,

    // PROFILE
    UPDATE_PROFILE: `${baseUrl}api/userAuth/updateProfiles`,

    // QR endpoint
    CREATE_QR_ENDPOINT: `${baseUrl}api/auth/qr/create`,
    UPLOAD_IMAGES_FILE: `${baseUrl}api/Template/upload`,

    // Template Manager
    GET_ALL_TEMPLATE: `${baseUrl}api/Template/List_ImeTemp`,
    GET_LAYOUT_DATA: `${baseUrl}api/Template/Single_ImeTem`,
    CREATE_TEMPLATE: `${baseUrl}api/Template/Create_ImeTemp`,
    UPDATE_TEMPLATE: `${baseUrl}api/Template/Update_ImeTemp`,
    DELETE_TEMPLATE: `${baseUrl}api/Template/Del_ImeTemp`,
    GET_TEMPLATE_IMAGE: `${baseUrl}GetTemplateImage`,
    GET_TEMPLATE_CSV: `${baseUrl}GetTemplateCSV`,


    // TEST MODULE
    CREATE_TEST: `${baseUrl}api/Template/CreateTest`,
    DELETE_TEST: `${baseUrl}api/Template/DeleteTest`,
    GET_TEST_LIST: `${baseUrl}api/Template/GetTestEmp`,
    UPDATE_TEST: `${baseUrl}api/Template/UpdateTest`,

    // Pre-Design
    PD_CREATE: `${baseUrl}api/CustomImg_Temp/CreateImgTemplate`,
    PD_UPDATE: `${baseUrl}api/CustomImg_Temp/UpdateImgTemplate`,
    PD_VIEW: `${baseUrl}api/CustomImg_Temp/ViewImgTempale`,
    PD_DELETE: `${baseUrl}api/CustomImg_Temp/DeleteImgTempale`,

    // Template Builder
    TB_GET: `${baseUrl}api/CustomImg_Temp/getimgtempDes`,
    TB_SAVE: `${baseUrl}api/CustomImg_Temp/createimgtempDes`,
    TB_DELETE: "api/CustomImg_Temp/DeleteimgtempDes",
    TB_UPDATE: `${baseUrl}api/CustomImg_Temp/updateimgtempDes`,

    //Data Finalization
    DF_LIST: "api/DataFinalization/DataFinalGetList",
    DF_REC_UPDATE: "api/DataFinalization/DataFinalRecUpdate",
    DF_FINAL_UPDATE: "api/DataFinalization/DataFinaledUpdate",


    GET_USER_ROLES: `${baseUrl}GetUserRole`,
    GET_PROCESS_DATA: `${baseUrl}ProcessData`,
    SCAN_FILES: `${baseUrl}api/OmrProcessing/process-omr`,
    SCAN_API_RESET: `${baseUrl}api/OmrProcessing/stop-processing`,
    REFRESH_SCANNER: `${baseUrl}RefreshScanner`,
    GET_PROCESS_24_PAGE_DATA: `${baseUrl}Process_24_Page_Booklet_Data`,
    SCAN_24_PAGE_FILES: `${baseUrl}Scan_24_Page_Booklet`,
    GET_PROCESS_32_PAGE_DATA: `${baseUrl}ProcessData`,
    SCAN_32_PAGE_FILES: `${baseUrl}Scan_32_Page_Booklet`,
    PAUSE_SCAN: `${baseUrl}api/OmrProcessing/pause-processing`,
    RESUME_SCAN: `${baseUrl}api/OmrProcessing/resume-processing`,
    SEND_FILE: `${baseUrl}SaveLayoutFiles`,
    LAST_RECORDS: `${baseUrl}api/showRecord/LastRec`,
    CANCEL_SCAN: `${baseUrl}CancelScan`,
    GENERATE_EXCEL: `${baseUrl}GenerateExcelFile`,
    CREATE_JOB: `${baseUrl}CreateJobs`,
    GET_ALL_JOBS: `${baseUrl}GetAllJobs`,
    DELETE_JOB: `${baseUrl}DeleteJob`,
    GET_JOB_DETAIL: `${baseUrl}GetJobById`,
    ASSIGN_JOB: `${baseUrl}AssignJob`,
    GET_ASSIGNED_JOB: `${baseUrl}GetJobQueueList`,
    GET_SCANNED_IMAGE: `${baseUrl}GetSampleData`,
    GET_JOB_COUNT: `${baseUrl}GetTotalJobCount`,
    START_JOB: `${baseUrl}StartJob`,
    FINISH_JOB: `${baseUrl}FinishJob`,
    UPDATE_JOB: `${baseUrl}UpdateJobs`,
    CHECK_PRINT: `${baseUrl}CheckPrintOption`,
    PRINT_DATA: `${baseUrl}PrintSetting`,
    GET_ROW_DATA: `${baseUrl}GetDataByRowRange`,
    GET_TOTAL_EXCEL_ROW: `${baseUrl}GetTotalExcelRow`,
    TOTAL_SCANNING: `${baseUrl}api/showRecord/Dash_AllRec`,
    ACCURACY_RATE: `${baseUrl}api/showRecord/Dash_Avrage`,

    //Result Generation and Merge Csv
    GETCSVHEADER: `${baseUrl}api/OmrProcessing/GetCSVHeader`,
    GENERATE_RESULT: `${baseUrl}api/AmityDemand/GenerateResultExcel`,
    GENERATE_RESULT_EXCEL2: `${baseUrl}api/ResultGenration/GenerateResultExcel2`,
    MERGECSV: `${baseUrl}api/AmityDemand/MargeCSV`,
    GET_DB_DATA: `${baseUrl}api/showRecord/GetDB_Rec`,
    DELETE_DB_DATA: `${baseUrl}api/showRecord/Delete_Rec`,

    // Pricing Api
    ADD_PACKAGE: `${baseUrl}api/Wallet/AddPackage`,
    DELETE_PACKAGE: `${baseUrl}api/Wallet/DeletePackage`,
    GET_PACKAGES: `${baseUrl}api/Wallet/ListPackages`,
    WALLET_RECHARGE: `${baseUrl}api/Wallet/RechargeWallet`,
    WALLET_TRAN: `${baseUrl}api/Wallet/GetWalletTran`,
    GET_WALLET: `${baseUrl}api/Wallet/GetWallet`,

    //Payment Api
    PAYMENT: `${baseUrl}api/Payments/create-order`,
    PAYMENT_VERIFICATION: `${baseUrl}api/Payments/verify`,
    PAYMENT_HISTORY: `${baseUrl}api/Wallet/PaymentHistory`,

    MAIN_URL: baseUrl,
  };
};

export default initializeUrls;
