import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { removeUser, updateUser, createUser, fetchAllUsers } from "../../services/api/userService";
import { toast } from "react-hot-toast";

const getAllUsers = createAsyncThunk("users/getAllUsers", async ({ currentPage, referenceId, statusFilter, roleFilter, debouncedSearchQuery, range }) => {
  try {
    const { data, status } = await fetchAllUsers(currentPage, statusFilter, roleFilter, debouncedSearchQuery, referenceId, range);

    if (status === 200) {
      return data;
    }
    return [];

  } catch (error) {
    return error.response?.data?.message || "Failed to fetch users";
  }
});

const createNewUser = createAsyncThunk("users/createNewUser", async (form) => {
  try {
    const { data, status } = await createUser(form)

    console.log(data)

    if (status === 200) {
      toast.success(data.message)
      return [];
    }

    if (data.state === false) {
      toast.error(data.message)
      return [];
    }
    return data;
  } catch (error) {
    return error.response?.data?.message || "Failed to create user";
  }
})

const deleteUser = createAsyncThunk("users/deleteUser", async (id) => {
  try {
    const {data, status} = await removeUser(id)

    console.log(data)

    if (status === 200) {
      toast.success(data.result)
      return [];
    }

    if (data.state === false) {
      toast.error(data.result)
      return [];
    }
    return data;
  } catch (error) {
    return error.response?.data?.result || "Failed to delete user";
  }
})

const updateUserbyId = createAsyncThunk("users/updateUser", async (form) => {
  
  try {
    const {data, status} = await updateUser(form)

    if (status === 200) {
      toast.success(data.message)
      return [];
    }
    return data;
  }
  catch (error) {
    return error.response?.data?.message || "Failed to update user";
  }
})

const initialState = {
  allUsers: [],
  totalPages: 0,
  loading: false,
  error: null,
  refreshUsers: false,
};

const userManagementSlice = createSlice({
  name: "users",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      // Fetch All Users
      .addCase(getAllUsers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getAllUsers.fulfilled, (state, action) => {
        state.loading = false;
        state.allUsers = action.payload?.result;
        state.totalPages = action.payload?.count
      })
      .addCase(getAllUsers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      //New user creation 
      .addCase(createNewUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createNewUser.fulfilled, (state) => {
        state.loading = false;
        state.refreshUsers = !state.refreshUsers;
      })
      .addCase(createNewUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Delete User
      .addCase(deleteUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteUser.fulfilled, (state) => {
        state.loading = false;
        state.refreshUsers = !state.refreshUsers;
      })
      .addCase(deleteUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // update USER
      .addCase(updateUserbyId.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateUserbyId.fulfilled, (state) => {
        state.loading = false;
        state.refreshUsers = !state.refreshUsers;
      })
      .addCase(updateUserbyId.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

  },
});

export default userManagementSlice.reducer;

export {
  getAllUsers, createNewUser, deleteUser, updateUserbyId
};