/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable no-unused-vars */
import { Link, useNavigate } from "react-router-dom";
import { FcGoogle } from "react-icons/fc";
import { MdSecurity } from "react-icons/md";
import React, { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import QRCode from "react-qr-code";

import { jwtDecode } from "jwt-decode";
import { sendLoginOtp, verifyOtp, createQREndpoint } from "../services/api/authService";
import { FiMail } from "react-icons/fi";

const Login = () => {
  const [modalOpen, setModalOpen] = useState(true);
  const [canResend, setCanResend] = useState(false);
  const [timer, setTimer] = useState(0);
  const [isOtpLoading, setIsOtpLoading] = useState(false);
  const [otpEmail, setOtpEmail] = useState("");
  const [otpValue, setOtpValue] = useState(["", "", "", "", "", ""]);
  const [activeField, setActiveField] = useState(null);
  const [qrData, setQrData] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isVerifying, setIsVerifying] = useState(false);

  const navigate = useNavigate();
  const inputRefs = useRef([]);

  const handleSuccessfulLogin = (token, successMessage = "Login Successful") => {
    localStorage.setItem("token", token);
    const decoded = jwtDecode(token);

    const userData = {
      role: decoded?.role,
      empid: decoded?.nameid,
      phone: decoded?.Phone,
      email: decoded?.email,
      userName: decoded?.unique_name,
      referenceId: decoded?.refranceId,
      lastName: decoded?.LastName,
      address: decoded?.address,
      city: decoded?.city,
      country: decoded?.contory,
      profileImage: decoded?.profileImage,
      state: decoded?.state,
      dob: decoded?.DateOfBirth,
      gender: decoded?.gender,
      zip: decoded?.pin,
    };

    localStorage.setItem("userData", JSON.stringify(userData));
    toast.success(successMessage);
    navigate("/app/index");
  };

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

  const sendOtp = async (e) => {
    e.preventDefault();

    if (!otpEmail) {
      toast.warn("Enter your email address");
      return;
    }

    try {
      setIsOtpLoading(true);
      const { data, status } = await sendLoginOtp({ email: otpEmail });

      if (status === 200) {
        if (data.state === true) {
          setTimer(60);
          toast.success(data.message);
          setModalOpen(false);
        } else if (data.state === false) {
          toast.error(data.message);
        }
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setIsOtpLoading(false);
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
      setIsOtpLoading(true);
      const { data, status } = await verifyOtp({ email: otpEmail, otp: otpCode });

      if (status === 200) {
        handleSuccessfulLogin(data.token, data.message);
      }
    } catch (error) {
      toast.error(error.response?.data);
    } finally {
      setIsOtpLoading(false);
    }
  };

  useEffect(() => {
    let timeoutId;
    let isMounted = true;

    const pollQR = async () => {
      const oldSessionId = localStorage.getItem("sessionId");

      try {
        const { data, status } = await createQREndpoint(oldSessionId);
        if (!isMounted) return;

        if (status === 200 && data.status === true) {
          setQrData(data?.data);
          setIsLoading(false);

          if (data?.sessionId) { localStorage.setItem("sessionId", data.sessionId); }

          if (data?.token) {
            setIsVerifying(true);
            handleSuccessfulLogin(data.token, "Login Successful");
            return;
          }
        }
      } catch (error) {
        if (isMounted) {
          console.error("QR Scan Error:", error?.message);
          setIsLoading(false);
        }
      }

      if (isMounted) {
        timeoutId = setTimeout(pollQR, 2000);
      }
    };

    pollQR();

    return () => {
      isMounted = false;
      clearTimeout(timeoutId);
    };
  }, [navigate]);

  return (
    <>
      {modalOpen ? (
        <div className="bg-white border-0 p-2 shadow-lg rounded-[15px] font-['Outfit]">
          <div className="p-4 md:py-8 text-center bg-[#F4F7FD] rounded-xl">
            <h2 className="font-bold text-gray-900 mb-2 text-4xl">Welcome Back!</h2>
            <p className="text-gray-900 text-sm font-semibold tracking-wide mb-3">
              Sign in to continue to{" "}
              <span className="text-blue-600 font-semibold tracking-wide">Image-based OMR</span>
            </p>

            <form className="text-left">
              <label htmlFor="emailAddress" className="block tracking-wide font-semibold text-gray-900 mb-2 text-[18px]">
                Login with OTP
              </label>

              <div className="mb-3">
                <label className="block font-semibold tracking-wide mb-1 text-[13px] text-[#1a1a1a]">
                  Email Address <span className="text-red-500">*</span>
                </label>
                <div
                  className={`flex items-center rounded-[10px] transition-all duration-200 bg-white ${activeField === "otpEmail" ? "border border-[#2f62ff] shadow-[0_0_0_3px_rgba(47,98,255,0.15)]" : "border border-[#e1e7f5]"
                    }`}
                >
                  <div className="flex items-center pl-3 pr-2 rounded-l-[10px] text-[#b0bac9]">
                    <FiMail size={18} className={activeField === "otpEmail" ? "text-[#2f62ff]" : "text-[#b0bac9]"} />
                  </div>
                  <input
                    type="email"
                    name="otpEmail"
                    className="w-full pl-2 pr-3 py-2 rounded-r-[10px] border-0 h-11.25 text-[14px] text-[#4a546e] focus:outline-none focus:ring-0 bg-transparent"
                    placeholder="Enter your email address"
                    value={otpEmail}
                    onChange={(e) => setOtpEmail(e.target.value)}
                    onFocus={() => setActiveField("otpEmail")}
                    onBlur={() => setActiveField(null)}
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                onClick={sendOtp}
                className="w-full tracking-wider text-white mb-4 shadow-sm h-12 rounded-[10px] border-none text-[15px] bg-[linear-gradient(270deg,#3969FE,#1047D5)] cursor-pointer">
                {isOtpLoading ? "Sending OTP..." : "Send OTP"}
              </button>

              <div className="border border-[#e1e7f5] rounded-[10px] mb-3 p-3 bg-white">
                <div className="flex items-center flex-wrap -mx-2">
                  <div className="w-7/12 px-2">
                    <h6 className="text-gray-900 tracking-wide text-[15px] font-bold">
                      Login with QR Code
                    </h6>
                    <p className="text-[13px] tracking-wide mb-0 leading-normal text-gray-600">
                      Scan QR code using your mobile to login
                    </p>
                  </div>
                  <div className="w-5/12 px-2 text-right flex items-center justify-end">
                    <span className="border-2 border-cd-brand p-2.5 rounded-xl inline-block bg-white">
                      <QRCode value={qrData?.sessionId || ""} size={90} />
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center text-center my-4">
                <div className="grow border-t border-gray-200"></div>
                <span className="mx-3 text-gray-500 text-xs font-bold uppercase tracking-[1px]">
                  OR
                </span>
                <div className="grow border-t border-gray-200"></div>
              </div>

              <button
                type="button"
                className="w-full text-gray-900 shadow-sm flex items-center justify-center font-semibold tracking-wide h-13.5 rounded-[10px] border border-[#e1e7f5] bg-white text-[15px] cursor-pointer"
              >
                <FcGoogle className="w-6.25 h-6.25 mr-3" />
                Continue with Google
              </button>

              <p className="text-center text-gray-500 my-4 text-[14px] tracking-wide">
                Don't have an account?{" "}
                <Link to="/auth/signup" className="text-blue-600 font-bold">
                  Sign Up
                </Link>
              </p>

              <div className="text-center text-gray-500 text-xs flex items-center justify-center">
                <span className="mr-1" role="img" aria-label="shield">
                  <MdSecurity size={20} color="#94a3b8" />
                </span>{" "}
                Your information is safe and secure with us.
              </div>
            </form>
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
                Sign in to continue to{" "}
                <a href="#omr" className="font-bold text-[#2f62ff] no-underline">
                  Image-based OMR
                </a>
              </p>
            </div>

            <div className="text-center mt-4 mb-4">
              <p className="mb-0 text-[18px] text-[#1e266d] font-semibold leading-[1.4]">
                Enter the 6-digit code sent to <br />
                <span className="text-[#1e266d]">{otpEmail}</span>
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
                    ref={(el) => (inputRefs.current[index] = el)}
                    onPaste={(e) => {
                      e.preventDefault();
                      const pasted = e.clipboardData.getData("text").slice(0, 6).split("");
                      setOtpValue((prev) => prev.map((val, i) => pasted[i] || val));
                      inputRefs.current[Math.min(pasted.length, 5)]?.focus();
                    }}
                  />
                  {index === 2 && (
                    <span className="mx-3 w-4.5 h-0.5 bg-[#b0bac9] inline-block" />
                  )}
                </React.Fragment>
              ))}
            </div>

            <div className="text-center mb-4">
              <p className="mb-0 text-[15px] text-[#1a1a1a] font-medium">
                Don’t receive code?{" "}
                <span
                  onClick={(e) => canResend && sendOtp(e)}
                  className={`font-bold ${!canResend ? "text-gray-400 cursor-not-allowed" : "cursor-pointer text-[#2f62ff]"}`}
                  style={{ color: !canResend ? "#b0bac9" : "#2f62ff", textDecoration: "none", }}>
                  Resend OTP
                </span>{" "}
                <span className="text-[#4a546e]">
                  {timer > 0 ? `in 00:${timer.toString().padStart(2, "0")}` : ""}
                </span>
              </p>
            </div>

            <button
              onClick={handleVerifyOtp}
              type="submit"
              className="w-full font-bold text-white shadow-sm h-12 rounded-[10px] border-none text-[15px] bg-[linear-gradient(270deg,#3969FE,#1047D5)] cursor-pointer">
              {isOtpLoading ? "Verifying..." : "Verify & Sign In"}
            </button>

            <div className="text-center text-gray-500 text-xs flex items-center justify-center mt-4">
              <span className="mr-1" role="img" aria-label="shield">
                <MdSecurity size={20} color="#94a3b8" />
              </span>{" "}
              Your information is safe and secure with us.
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Login;