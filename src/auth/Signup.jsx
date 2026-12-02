/* eslint-disable react-hooks/set-state-in-effect */
import { verifyOtp, createUserWithOtp } from "../services/api/authService";
import { jwtDecode } from 'jwt-decode';
import React, { useEffect, useRef, useState } from 'react';
import { FcGoogle } from 'react-icons/fc';
import { FiUser, FiMail, FiShield, FiPhone } from 'react-icons/fi';
import { MdSecurity } from 'react-icons/md';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

const SignUpCard = () => {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
  });
  const [modalOpen, setModalOpen] = useState(true);
  const [canResend, setCanResend] = useState(false);
  const [timer, setTimer] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [otpValue, setOtpValue] = useState(["", "", "", "", "", ""]);
  const navigate = useNavigate();
  const [activeField, setActiveField] = useState(null);
  const inputRefs = useRef([]);

  const handleOtpChange = (element, index) => {
    if (isNaN(element.value)) return false;

    const newOtp = [...otpValue];
    newOtp[index] = element.value;
    setOtpValue(newOtp);

    if (element.value !== "" && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (e, index) => {
    if (e.key === "Backspace" && !otpValue[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  useEffect(() => {
    
    if (timer === 0) {
      setCanResend(true);
      return;
    }

    setCanResend(false);

    const counter = setInterval(() => {
      setTimer((prevTime) => prevTime - 1);
    }, 1000);

    return () => clearInterval(counter);
  }, [timer]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();

    if (!formData.email || !formData.fullName || !formData.phone) {
      toast.warn("Fill all the fields");
      return;
    }
    const payload = {
      email: formData.email,
      phone: formData.phone,
      fullName: formData.fullName
    };
    try {
      setIsLoading(true);
      const { data, status } = await createUserWithOtp(payload);


      if (status === 200) {
        if (data.state === true) {
          toast.success(data.message);
          setTimer(60);
          setModalOpen(false);
        } else {
          toast.error(data.message);
        }
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();

    if (otpValue.some((val) => val === "")) {
      toast.warn("Enter OTP");
      return;
    }

    const otpCode = otpValue.join("");

    try {
      setIsLoading(true);
      const { status, data } = await verifyOtp({ email: formData.email, otp: otpCode });

      if (status === 200) {
        localStorage.setItem("token", data.token);
        const decoded = jwtDecode(data.token);

        localStorage.setItem(
          "userData",
          JSON.stringify({
            role: decoded.role,
            empid: decoded.nameid,
            phone: decoded.Phone,
            email: decoded.email,
            userName: decoded.unique_name,
            referenceId: decoded.refranceId,
          }),
        );
        toast.success(data.message);
        navigate("/app/index");
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const inputFields = [
    { name: 'fullName', label: 'Full Name', type: 'text', placeholder: 'Enter your full name', icon: <FiUser size={18} /> },
    { name: 'email', label: 'Email Address', type: 'email', placeholder: 'Enter your email address', icon: <FiMail size={18} /> },
    { name: 'phone', label: 'Phone', type: 'tel', placeholder: 'Enter your phone number', maxLength: 10, icon: <FiPhone size={18} /> }
  ];

  return (
    <>
      {modalOpen ? (
        <div className="border-0 shadow-sm p-2 w-full max-w-130 rounded-xl bg-white">
          <div className="bg-[#F4F7FD] rounded-xl p-5">
            <div className="text-center">
              <h1 className="text-black text-[32px] tracking-[-0.5px] font-bold">
                Create Your Account
              </h1>
              <p className="text-[15px] text-[#1a1a1a] font-medium">
                Sign up to continue to{' '}
                <a href="#omr" className="text-[#2f62ff] no-underline">
                  Image-based OMR
                </a>
              </p>
            </div>

            <div className="mt-3 mb-3">
              <h5 className="text-[#1e266d] text-[18px] font-semibold">
                Sign Up with OTP
              </h5>
            </div>

            <form onSubmit={handleSendOtp}>
              {inputFields.map((field) => {
                const isActive = activeField === field.name;
                return (
                  <div className="mb-3" key={field.name}>
                    <label className="font-semibold tracking-wider mb-1 block text-[13px] text-[#1a1a1a]">
                      {field.label} <span className="text-red-500">*</span>
                    </label>
                    <div className={`flex items-center rounded-[10px] transition-all duration-200 bg-white ${isActive ? 'border border-[#2f62ff] shadow-[0_0_0_3px_rgba(47,98,255,0.15)]' : 'border border-[#e1e7f5]'}`}
                    >
                      <div className="flex items-center pl-3 pr-2 rounded-l-[10px]">
                        <span className={`inline-flex transition-all duration-200 ${isActive ? 'text-[#2f62ff]' : 'text-[#b0bac9]'}`}>
                          {field.icon}
                        </span>
                      </div>
                      <input
                        type={field.type}
                        name={field.name}
                        className="w-full pl-2 pr-3 py-2 rounded-r-[10px] border-0 h-11.25 text-[14px] text-[#4a546e] focus:outline-none focus:ring-0 bg-transparent"
                        placeholder={field.placeholder}
                        maxLength={field.maxLength}
                        value={formData[field.name]}
                        onChange={handleChange}
                        onFocus={() => setActiveField(field.name)}
                        onBlur={() => setActiveField(null)}
                        required
                      />
                    </div>
                  </div>
                );
              })}

              <button
                type="submit"
                className="w-full tracking-wide text-white shadow-sm h-12 rounded-[10px] border-none text-[15px] bg-[linear-gradient(270deg,#3969FE,#1047D5)] cursor-pointer"
              >
                Send OTP
              </button>
            </form>

            <div className="flex items-center my-4">
              <div className="grow h-px bg-[#e2e8f0]"></div>
              <span className="mx-3 font-bold text-[#718096] text-[13px]">OR</span>
              <div className="grow h-px bg-[#e2e8f0]"></div>
            </div>

            <button
              type="button"
              className="w-full text-gray-900 shadow-sm flex items-center justify-center font-semibold tracking-wide h-13.5 rounded-[10px] border border-[#e1e7f5] bg-white text-[15px] cursor-pointer"
            >
              <FcGoogle className="w-6.25 h-6.25 mr-3" />
              Continue with Google
            </button>

            <div className="text-center mt-4 mb-4">
              <p className="mb-0 text-[15px] text-[#656565]  tracking-wide">
                If you have an account.{' '}
                <span onClick={() => navigate(-1)} className="font-bold text-[#2f62ff] no-underline cursor-pointer">
                  Login
                </span>
              </p>
            </div>

            <div className="text-center flex items-center justify-center text-[#707070] text-[13px] font-normal">
              <FiShield className="mr-2 text-[#707070]" size={16} />
              <span>Your information is safe and secure with us.</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl p-2.5 shadow-[0_4px_6px_rgba(0,0,0,0.1)]">
          <div className="text-center w-full py-8 px-4 bg-[#F4F7FD] rounded-xl">
            <div className="text-center mb-2">
              <h1 className="font-bold mb-2 text-black text-[32px] tracking-[-0.5px]">
                Verify Your OTP!
              </h1>
              <p className="mb-0 text-[15px] text-[#1a1a1a] font-medium">
                Sign in to continue to{' '}
                <a href="#omr" className="font-bold text-[#2f62ff] no-underline">
                  Image-based OMR
                </a>
              </p>
            </div>

            <div className="text-center mt-4 mb-4">
              <p className="mb-0 text-[18px] text-[#1e266d] font-semibold leading-[1.4]">
                Enter the 6-digit code sent to <br />
                <span className="text-[#1e266d]">a*****.com</span>
              </p>
            </div>

            <div className="flex justify-center items-center mb-4">
              {otpValue.map((data, index) => (
                <React.Fragment key={index}>
                  <input
                    type="text"
                    maxLength="1"
                    className="text-center form-control bg-white mx-1 border border-[#e1e7f5] rounded-[10px] w-11.5 h-11.5 text-[15px] font-medium text-[#4a546e] focus:outline-none focus:ring-0 shadow-none p-0"
                    placeholder="0"
                    value={data}
                    onChange={(e) => handleOtpChange(e.target, index)}
                    onKeyDown={(e) => handleKeyDown(e, index)}
                    onPaste={(e) => {
                      e.preventDefault();
                      const pasted = e.clipboardData.getData("text").slice(0, 6).split("");
                      setOtpValue((prev) => prev.map((val, i) => pasted[i] || val));
                      inputRefs.current[Math.min(pasted.length, 5)]?.focus();
                    }}
                    ref={(el) => (inputRefs.current[index] = el)}
                  />
                  {index === 2 && (
                    <span className="mx-3 w-4.5 h-0.5 bg-[#b0bac9] inline-block" />
                  )}
                </React.Fragment>
              ))}
            </div>

            <div className="text-center mb-4">
              <p className="mb-0 text-[15px] text-[#1a1a1a] font-medium">
                Don’t receive code?{' '}
                <span
                  onClick={(e) => canResend && handleSendOtp(e)}
                  className={`font-bold ${!canResend ? "text-gray-400 cursor-not-allowed" : "cursor-pointer text-[#2f62ff]"}`}
                  style={{
                    color: !canResend ? "#b0bac9" : "#2f62ff",
                    textDecoration: "none",
                  }}
                >
                  Resent OTP
                </span>{' '}
                <span className="text-[#4a546e]">
                  {timer > 0 ? `in 00:${timer.toString().padStart(2, '0')}` : ""}
                </span>
              </p>
            </div>

            <button
              onClick={handleVerifyOtp}
              type="submit"
              className="w-full font-bold text-white shadow-sm h-12 rounded-[10px] border-none text-[15px] bg-[linear-gradient(270deg,#3969FE,#1047D5)] cursor-pointer"
            >
              {isLoading ? "Verifying..." : "Verify & Sign In"}
            </button>

            <div className="text-center text-gray-500 text-xs flex items-center justify-center mt-4">
              <span className="mr-1" role="img" aria-label="shield"><MdSecurity size={20} color="#94a3b8" /></span> Your information is safe and secure with us.
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default SignUpCard;