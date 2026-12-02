import { updateProfile } from "../services/api/userService";
import { useRef, useState } from 'react';
import { FiUser, FiCamera, FiTrash2, FiChevronDown } from 'react-icons/fi';
import { toast } from 'react-hot-toast';

const countryList = [
  { code: 'US', name: 'United States' },
  { code: 'CA', name: 'Canada' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'IN', name: 'India' },
  { code: 'AU', name: 'Australia' }
];

const EditProfile = () => {
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isHover, setIsHover] = useState(false);

  // Read userData once on mount
  const baseUrl = import.meta.env.VITE_BACKEND_URL;
  const storedUserData = JSON.parse(localStorage.getItem('userData')) || {};

  // Initialize imagePreview directly from storedUserData to avoid useEffect
  const initialImagePreview = storedUserData.profileImage
    ? `${baseUrl}wwwroot\\ProfilePicture\\${storedUserData.empid}\\${storedUserData.profileImage}`
    : null;
  const [imagePreview, setImagePreview] = useState(initialImagePreview);

  const [formData, setFormData] = useState(() => ({
    firstName: storedUserData.userName || storedUserData.firstName || "",
    lastName: storedUserData.lastName || "",
    email: storedUserData.email || "",
    phone: storedUserData.phone || "",
    dob: storedUserData.dob || "",
    gender: storedUserData.gender || "",
    address: storedUserData.address || "",
    city: storedUserData.city || "",
    stateProvince: storedUserData.state || "",
    zipCode: storedUserData.zip || "",
    country: storedUserData.country || "",
    profilePicture: null
  }));

  const handleChange = (e) => {
    let { name, value, type } = e.target;

    if (name === 'phone') {
      value = value.replace(/[^0-9]/g, '').slice(0, 10);
    }

    if (name === 'zipCode') {
      value = value.replace(/[^0-9]/g, '').slice(0, 6);
    }

    if (name === 'city') {
      value = value.replace(/[0-9]/g, '');
    }

    setFormData(prevData => ({
      ...prevData,
      [name]: value
    }));

    if (type === 'select-one') {
      e.target.blur();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.firstName || !formData.email || !formData.dob || !formData.gender) {
      toast.warning("Fill all the required fields");
      return;
    }

    try {
      const res = await updateProfile(formData);
      console.log(res);

      if (res.status === true) {
        const hadImage = !!storedUserData.profileImage;
        const nowHasImage = !!imagePreview;
        const imageDeleted = hadImage && !nowHasImage;

        const updatedUserData = {
          ...storedUserData,
          userName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
          phone: formData.phone,
          dob: formData.dob,
          gender: formData.gender,
          address: formData.address,
          city: formData.city,
          state: formData.stateProvince,
          zip: formData.zipCode,
          country: formData.country,
          profileImage: imageDeleted ? null : (formData.profilePicture ? formData.profilePicture.name : storedUserData.profileImage)
        };

        localStorage.setItem("userData", JSON.stringify(updatedUserData));
        toast.success(res.message || "Profile updated successfully");
      } else {
        toast.error(res.message || "Failed to update profile");
      }
    } catch (error) {
      toast.error(error.message || "Error saving data");
      console.error("Profile update error:", error);
    }
  };

  const handleFile = (file) => {
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);

      setFormData(prev => ({
        ...prev,
        profilePicture: file
      }));
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    handleFile(file);
  };

  const handleDeleteImage = () => {
    setImagePreview(null);
    setFormData(prev => ({
      ...prev,
      profilePicture: null
    }));
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files.length) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
    setIsHover(false);
  };

  // Reusable Tailwind Input Class String
  const inputClassName = "w-full px-4 py-3.5 rounded-lg border border-slate-300 text-slate-900 text-base outline-none transition-all duration-150 focus:border-[#123EFF] focus:ring-4 focus:ring-red-500/10 bg-white";
  const selectClassName = "w-full h-[52px] px-4 rounded-lg border border-slate-300 text-slate-700 cursor-pointer text-base outline-none appearance-none transition-all duration-150 focus:border-[#123EFF] focus:ring-4 focus:ring-red-500/10 bg-white";

  return (
    <div className="bg-white font-['Outfit'] overflow-y-auto flex items-center justify-center">
      <div className="w-full border border-slate-200 rounded-2xl p-6 md:p-8 h-fit bg-white shadow-sm">

        {/* Header Section */}
        <div className="mb-6 pb-4 border-b border-slate-100">
          <h2 className="font-bold text-slate-900 text-2xl md:text-3xl m-0">
            Edit Profile
          </h2>
          <p className="text-slate-500 text-base mt-1">
            Update your personal details and profile picture.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Profile Picture Upload Section (Left Column) */}
          <div className="md:col-span-4 lg:col-span-3">
            <div
              className={`flex flex-col items-center justify-center text-center p-6 border-2 border-dashed rounded-2xl cursor-pointer transition-colors duration-200 ${
                isDragging
                  ? 'border-[#123EFF] bg-blue-50'
                  : isHover
                  ? 'border-slate-300 bg-slate-50'
                  : 'border-slate-300 bg-white'
              }`}
              onClick={() => fileInputRef.current.click()}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onMouseEnter={() => !isDragging && setIsHover(true)}
              onMouseLeave={() => !isDragging && setIsHover(false)}
            >
              {/* Hidden File Input */}
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleImageUpload}
                className="hidden"
                accept="image/png, image/jpeg"
              />

              {imagePreview ? (
                <>
                  <div className="relative mb-3 w-[120px] h-[120px]">
                    <img
                      src={imagePreview}
                      alt="Profile Preview"
                      className="w-full h-full rounded-full object-cover shadow-sm"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteImage();
                      }}
                      aria-label="Remove picture"
                      className="absolute bottom-0 right-0 w-9 h-9 bg-white rounded-full shadow-md flex items-center justify-center border-0 cursor-pointer z-10 hover:bg-slate-50 transition-colors"
                    >
                      <FiTrash2 size={18} className="text-slate-600" />
                    </button>
                  </div>
                  <span className="font-semibold text-slate-900 text-base mb-1">
                    Profile Picture
                  </span>
                </>
              ) : (
                <>
                  <div className="relative mb-3 w-[120px] h-[120px]">
                    <div className="flex items-center justify-center w-full h-full bg-slate-100 rounded-full">
                      <FiUser size={48} className="text-slate-400" strokeWidth={1.5} />
                    </div>
                    <div className="absolute bottom-0 right-0 w-9 h-9 bg-white rounded-full shadow-md flex items-center justify-center border border-slate-200">
                      <FiCamera size={18} className="text-slate-600" />
                    </div>
                  </div>
                  <span className="text-xs lg:text-sm font-semibold text-slate-900 mb-1 leading-snug">
                    Drag & drop or click to upload
                  </span>
                  <span className="text-[12px] font-medium text-slate-500">
                    Upload Up to 5 MB
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Form Section (Right Column) */}
          <div className="md:col-span-8 lg:col-span-9">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-medium text-sm md:text-base mb-1.5">
                    First Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Enter first name"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleChange}
                    className={inputClassName}
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-medium text-sm md:text-base mb-1.5">
                    Last Name
                  </label>
                  <input
                    type="text"
                    placeholder="Enter last name"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleChange}
                    className={inputClassName}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-medium text-sm md:text-base mb-1.5">
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    placeholder="name@example.com"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    className={inputClassName}
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-medium text-sm md:text-base mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    placeholder="+1 (555) 000-0000"
                    name="phone"
                    maxLength="10"
                    value={formData.phone}
                    onChange={handleChange}
                    className={inputClassName}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-medium text-sm md:text-base mb-1.5">
                    Date Of Birth <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    name="dob"
                    value={formData.dob}
                    onChange={handleChange}
                    max={new Date().toISOString().split("T")[0]}
                    className={inputClassName}
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-medium text-sm md:text-base mb-1.5">
                    Gender <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <select
                      name="gender"
                      value={formData.gender}
                      onChange={handleChange}
                      className={selectClassName}
                    >
                      <option value="" disabled>Select gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                    <FiChevronDown
                      className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400"
                      size={20}
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-medium text-sm md:text-base mb-1.5">
                  Address
                </label>
                <input
                  type="text"
                  placeholder="Street address, apartment, suite, etc."
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  className={inputClassName}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-medium text-sm md:text-base mb-1.5">
                    City
                  </label>
                  <input
                    type="text"
                    placeholder="City name"
                    name="city"
                    value={formData.city}
                    onChange={handleChange}
                    className={inputClassName}
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-medium text-sm md:text-base mb-1.5">
                    State/Province
                  </label>
                  <input
                    type="text"
                    placeholder="State/Province"
                    name="stateProvince"
                    value={formData.stateProvince}
                    onChange={handleChange}
                    className={inputClassName}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-medium text-sm md:text-base mb-1.5">
                    Zip/Postal Code
                  </label>
                  <input
                    type="number"
                    placeholder="00000"
                    name="zipCode"
                    value={formData.zipCode}
                    onChange={handleChange}
                    className={inputClassName}
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-medium text-sm md:text-base mb-1.5">
                    Country
                  </label>
                  <div className="relative">
                    <select
                      name="country"
                      value={formData.country}
                      onChange={handleChange}
                      className={selectClassName}
                    >
                      <option value="" disabled>Select country</option>
                      {countryList.map((country) => (
                        <option key={country.code} value={country.code}>
                          {country.name}
                        </option>
                      ))}
                    </select>
                    <FiChevronDown
                      className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400"
                      size={20}
                    />
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex w-full justify-end gap-3 pt-4">
                <button
                  type="button"
                  className="px-6 py-2.5 rounded-lg font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors duration-150 border-0 cursor-pointer text-base"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-8 py-2.5 rounded-lg font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors duration-150 border-0 cursor-pointer text-base shadow-sm"
                >
                  Save <span className="hidden lg:inline">Changes</span>
                </button>
              </div>

            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditProfile;