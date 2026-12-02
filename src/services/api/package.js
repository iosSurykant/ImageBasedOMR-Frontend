import axiosApi from "../../Interceptor/axios";


export const addPackage = async (data) =>{
    return axiosApi.post(`${import.meta.env.VITE_BACKEND_URL}api/Wallet/AddPackage`, data)
}

export const packageList = async (data) =>{
    return axiosApi.get(`${import.meta.env.VITE_BACKEND_URL}api/Wallet/ListPackages`, data)
}

export const deletePackage = async (PackId) =>{
    return axiosApi.delete(`${import.meta.env.VITE_BACKEND_URL}api/Wallet/DeletePackage?PackId=${encodeURIComponent(PackId)}`)
}

export const updatePackage = async (data) =>{
    return axiosApi.patch(`${import.meta.env.VITE_BACKEND_URL}api/Wallet/PatchPackage`, data)
}