import axiosApi from "../../Interceptor/axios"


//OPERATOR AND MODERATOR
export const createUser = async (data) => {
  const { name, email, cont, role, referenceId } = data;
  return axiosApi.post(
    `${import.meta.env.VITE_BACKEND_URL}api/userAuth/SignUp?name=${name}&email=${email}&cont=${cont}&role=${role}&refranceId=${referenceId}`,
  );
};

export const fetchAllUsers = async (currentPage,statusFilter,roleFilter,debouncedSearchQuery,referenceId, range) => {
  const pageNumber = currentPage
  const role = roleFilter
  const search = debouncedSearchQuery
  const isLogg = statusFilter

  return axiosApi.post(`${import.meta.env.VITE_BACKEND_URL}api/userAuth/GetList`, { pageNumber, range, isLogg, role, search, referenceId });
};

export const removeUser = async (id) => {
  return axiosApi.delete(`${import.meta.env.VITE_BACKEND_URL}api/userAuth/DeleteEmp?idEmp=${id}`);
};

export const updateUser = async (data) => {
  return axiosApi.put(`${import.meta.env.VITE_BACKEND_URL}api/userAuth/Update`, null, {
    params: {
      EmpId: data.EmpId,
      name: data.name,
      email: data.email,
      pwd: data.pwd,
      cont: data.cont,
      role: data.role,
    },
  });
};

export const logout = async () =>{
  return axiosApi.get(`${import.meta.env.VITE_BACKEND_URL}api/userAuth/DeviceLogOut`);
}


// PROFILE UPDATE
export const updateProfile = async (data) => {

  const { dob, gender, address,  city,  stateProvince, zipCode, country, firstName, lastName,  phone, profilePicture } = data;

  console.log(profilePicture)

  const formData = new FormData();
  formData.append("firstName", firstName || "");
  formData.append("lastName", lastName || "");
  formData.append("contact", phone || "");
  formData.append("DOB", dob || "");
  formData.append("gender", gender || "");
  formData.append("address", address || "");
  formData.append("city", city || "");
  formData.append("state", stateProvince || "");
  formData.append("pin", zipCode || "");
  formData.append("country", country || "");

  // Always append Updateimage
  if (profilePicture instanceof File) {
    formData.append("Updateimage", profilePicture);
  } else {
    formData.append("Updateimage", "");
  }

  return axiosApi.post(`${import.meta.env.VITE_BACKEND_URL}/update_profile`, formData);
};