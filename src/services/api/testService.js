import axiosApi from './../../Interceptor/axios';

export const createTest = async (formData) => {
    const { testName, template, testId, notes, } = formData
    const body = { testName, templateId: template, testId, notes, }
    return await axiosApi.post(`${import.meta.env.VITE_BACKEND_URL}api/Template/CreateTest`, body);
};

export const getTestList = async (search, page, range) => {
    const requestBody = { page, range, search: search || "", };

    const response = await axiosApi.post(`${import.meta.env.VITE_BACKEND_URL}api/Template/GetTestEmp`, requestBody);
    return response;
};


export const uploadImagesFiles = async ({ testName, formData }) => {
    const endpoint = `${import.meta.env.VITE_BACKEND_URL}api/Template/upload`;
    return await axiosApi.post(endpoint, formData, {
        params: { TestName: testName, },
    });
};

export const deleteTest = async (testId) => {
    return axiosApi.delete(`${import.meta.env.VITE_BACKEND_URL}api/Template/DeleteTest?testId=${testId}`)
}

export const updateTest = async (formData) => {

    const body = {
        templateId: formData.template,
        testName: formData.testName,
        testId: formData.testId,
        notes: formData.notes,
        status: "string"
    }
    return axiosApi.put(`${import.meta.env.VITE_BACKEND_URL}api/Template/UpdateTest`, body)
}
