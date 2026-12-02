import axiosApi from "../../Interceptor/axios";

// Via a OTP
export const createUserWithOtp = async (data) => {
  return axiosApi.post(
    `${import.meta.env.VITE_BACKEND_URL}api/userAuth/SignUpMob?name=${data.fullName}&email=${data.email}&cont=${data.phone}`,
  );
};

export const verifyOtp = async (data) => {
  const { email: otpEmail, otp: otpCode } = data;
  return axiosApi.post(`${import.meta.env.VITE_BACKEND_URL}api/userAuth/Verify?email=${otpEmail}&Otp=${otpCode}`);
};

export const sendLoginOtp = async ({email}) => {
  return axiosApi.post(`${import.meta.env.VITE_BACKEND_URL}api/userAuth/ForgetRequest?email=${email}`);
}

export const createQREndpoint = async (oldSessionId) => {
  const query = oldSessionId ? `?sessionId=${encodeURIComponent(oldSessionId)}` : "";
  return axiosApi.post(`${import.meta.env.VITE_BACKEND_URL}api/auth/qr/create${query}`);
};
