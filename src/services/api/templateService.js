import axiosApi from "../../Interceptor/axios";

// GET api/Template/List_ImeTemp
//   no args                 -> every template (used by Test & Scan, Create Test, Live Scan ...)
//   { Range, pageNo }       -> one page: Range = rows per page, pageNo = page number (1 based)
export const getAllTemplate = async ({ Range, pageNo } = {}) => {
    const params = {};
    if (Range !== undefined && pageNo !== undefined) {
        params.Range = Range;
        params.pageNo = pageNo;
    }
    return await axiosApi.get(`${import.meta.env.VITE_BACKEND_URL}api/Template/List_ImeTemp`, { params });
};

// GET Template/CreateTest_Template?CreatePreDesign_Temp=false
// Templates shown in "Select Template" when creating a test (false = custom templates, true = pre-designed).
export const getCreateTestTemplates = async () => {
    const res = await axiosApi.get(`${import.meta.env.VITE_BACKEND_URL}Template/CreateTest_Template`, {
        params: { CreatePreDesign_Temp: false },
    });
    const body = res?.data;
    const rows = Array.isArray(body) ? body : Array.isArray(body?.body) ? body.body : Array.isArray(body?.data) ? body.data : [];
    return rows.map((r) => ({
        id: r.id ?? r.templateId,
        label: r.fileName || r.templateName || `Template ${r.id ?? r.templateId}`,
    }));
};

export const createTemplate = async (templateName, image, empId, description) => {
    const formData = new FormData();
    formData.append("ImgTemp", image);
    return await axiosApi.post(`${import.meta.env.VITE_BACKEND_URL}api/Template/Create_ImeTemp?TempName=${encodeURIComponent(templateName)}&empId=${encodeURIComponent(empId)}&description=${encodeURIComponent(description)}`, formData);
};

export const deleteTemplateById = async (id) => {
    return await axiosApi.delete(`${import.meta.env.VITE_BACKEND_URL}api/Template/Del_ImeTemp?id=${id}`);
};

export const getLayoutDataById = async (id) => {
    return axiosApi.get(`${import.meta.env.VITE_BACKEND_URL}api/Template/Single_ImeTem?id=${id}`)
};

export const updateTemplate = async (FileName, jsonFile) => {
    const endpoint = `${import.meta.env.VITE_BACKEND_URL}api/Template/Update_ImeTemp?FileName=${encodeURIComponent(FileName)}`;
    const formData = new FormData();
    formData.append("tempName", jsonFile);
    return await axiosApi.put(endpoint, formData);
};