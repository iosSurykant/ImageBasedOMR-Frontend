import { useEffect, useState } from "react";
import { RxCross2 } from "react-icons/rx";
import { FiUserPlus, FiEdit2, FiLock } from "react-icons/fi";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-hot-toast";
import { updateUserbyId, createNewUser, } from "../../redux/reducers/UserManagementSlice";

// react-hot-toast has no toast.warning(), so use the base toast with an icon
const warn = (msg) => toast(msg, { icon: "⚠️" });

const CreateUserForm = ({ setCreateModal, createModal, userId }) => {
  const dispatch = useDispatch();
  const isEdit = Boolean(userId);

  const userData = JSON.parse(localStorage.getItem("userData") || "{}");
  const referenceId = userData?.referenceId || "";

  const allUsers = useSelector(
    (state) => state.UserData?.allUsers || []
  );

  const findUserById = allUsers.find((user) => user.empId === userId);

  const [form, setForm] = useState({
    name: "",
    email: "",
    pwd: "",
    role: "",
    cont: "",
    cnfpwd: "",
    EmpId: "",
    referenceId: referenceId,
  });

  useEffect(() => {
    if (findUserById) {
      setForm({
        name: findUserById.empName,
        email: findUserById.empEmail,
        pwd: findUserById.password,
        role: findUserById.role,
        cont: findUserById.contact,
        cnfpwd: findUserById.password,
        EmpId: findUserById.empId,
        referenceId: findUserById.refranceId,
      });
    }
  }, [findUserById, referenceId]);

  const handleChange = (e) => {
    const { value, name } = e.target;

    if (name === "cont") {
      if (!/^\d*$/.test(value) || value.length > 10) return;
    }

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // the password is only required (and checked) when creating a user
    if (
      !form.name ||
      !form.email ||
      !form.role ||
      !form.cont
      // || (!isEdit && !form.pwd)
    ) {
      warn("Please fill all the fields");
      return;
    }

    if (!form.referenceId) {
      warn("Please provide a reference ID");
      return;
    }

    // if (!isEdit && form.cnfpwd !== form.pwd) {
    //   warn("Passwords do not match");
    //   return;
    // }

    if (isEdit) {
      dispatch(updateUserbyId(form));
    } else {
      dispatch(createNewUser(form));
    }

    setCreateModal(false);
  };

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100";

  const readOnlyClass =
    "w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-400 outline-none";

  const labelClass =
    "mb-1.5 block text-sm font-semibold text-slate-700";

  if (!createModal) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 font-['outfit'] backdrop-blur-[2px]">
      <div role="dialog" aria-modal="true" aria-label={isEdit ? "Update user" : "Create user"} className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 bg-linear-to-r from-[#EEF3FF] via-white to-[#E6EEFF] px-6 py-5 sm:px-8">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-linear-to-br from-[#1047D5] to-[#3969FE] text-white shadow-md shadow-blue-600/25">
              {isEdit ? <FiEdit2 size={18} /> : <FiUserPlus size={18} />}
            </span>
            <div>
              <h2 className="m-0 text-xl font-semibold text-slate-900">
                {isEdit ? "Update User" : "Create User"}
              </h2>

              <p className="m-0 mt-0.5 text-sm text-slate-500">
                {isEdit ? "Change the name, phone number or role." : "Create a new operator or moderator account."}
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close"
            onClick={() => setCreateModal(false)}
            className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg bg-white text-lg text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-100"
          >
            <RxCross2 />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 sm:p-8">
          {/* Name */}
          <div className="mb-4">
            <label htmlFor="cu-name" className={labelClass}>
              Name <span className="text-red-500">*</span>
            </label>

            <input
              id="cu-name"
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              className={inputClass}
              placeholder="Enter full name"
            />
          </div>

          {/* Email: can be typed when creating, read-only when updating */}
          <div className="mb-4">
            <label htmlFor="cu-email" className={labelClass}>
              Email <span className="text-red-500">*</span>
            </label>

            <div className="relative">
              <input
                id="cu-email"
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                readOnly={isEdit}
                aria-readonly={isEdit}
                tabIndex={isEdit ? -1 : undefined}
                className={isEdit ? `${readOnlyClass} pr-10` : inputClass}
                placeholder="Enter email address"
              />
              {isEdit && <FiLock size={15} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />}
            </div>
            {isEdit && <p className="m-0 mt-1 text-xs text-slate-400">The email can't be changed.</p>}
          </div>

          {/* Phone Number */}
          <div className="mb-4">
            <label htmlFor="cu-cont" className={labelClass}>
              Phone Number <span className="text-red-500">*</span>
            </label>

            <input
              id="cu-cont"
              type="tel"
              name="cont"
              maxLength={10}
              value={form.cont}
              onChange={handleChange}
              className={inputClass}
              placeholder="Enter 10 digit mobile number"
            />
          </div>

          {/* Role */}
          <div className="mb-4">
            <label htmlFor="cu-role" className={labelClass}>
              Role <span className="text-red-500">*</span>
            </label>

            <select
              id="cu-role"
              name="role"
              value={form.role}
              onChange={handleChange}
              className={`${inputClass} cursor-pointer appearance-none bg-[url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E")] bg-[length:16px_16px] bg-[right_16px_center] bg-no-repeat pr-10`}
            >
              <option value="" disabled>
                Select Role
              </option>
              <option value="operator">Operator</option>
              <option value="moderator">Moderator</option>
            </select>
          </div>

          {/* Reference Code */}
          <div className="mb-4">
            <label htmlFor="cu-ref" className={labelClass}>Reference Code</label>

            <input
              id="cu-ref"
              type="text"
              value={form.referenceId}
              placeholder="Auto-generated"
              readOnly
              className={readOnlyClass}
            />
          </div>

          {/* Passwords: only when creating a user */}
          {/* {!isEdit && (
            <>
              <div className="mb-4">
                <label htmlFor="cu-pwd" className={labelClass}>
                  Password <span className="text-red-500">*</span>
                </label>

                <input
                  id="cu-pwd"
                  type="password"
                  name="pwd"
                  value={form.pwd}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Enter password"
                />
              </div>

              <div className="mb-6">
                <label htmlFor="cu-cnfpwd" className={labelClass}>
                  Confirm Password <span className="text-red-500">*</span>
                </label>

                <input
                  id="cu-cnfpwd"
                  type="password"
                  name="cnfpwd"
                  value={form.cnfpwd}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Enter confirm password"
                />
              </div>
            </>
          )} */}

          {/* Action Buttons */}
          <div className={`flex flex-wrap justify-end gap-3 pt-2 ${isEdit ? "mt-6" : ""}`}>
            <button
              type="button"
              onClick={() => setCreateModal(false)}
              className="cursor-pointer rounded-xl bg-white px-6 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="cursor-pointer rounded-xl bg-linear-to-r from-[#1047D5] to-[#3969FE] px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition hover:-translate-y-0.5 hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-blue-300"
            >
              {isEdit ? "Update User" : "Create User"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateUserForm;