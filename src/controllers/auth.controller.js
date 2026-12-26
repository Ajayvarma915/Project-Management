import { User, PRIVATE_USER_FIELDS } from "../models/user.models.js";
import asyncHandler from "../utils/async-handler.js";
import ApiResponse from "../utils/api-response.js";
import Apierror from "../utils/api-error.js";
import { emailVerificationMailGen, forgotPasswordMailGen, sendEmail } from "../utils/mail.js";
import crypto from 'crypto'
import jwt from 'jsonwebtoken'
import { cookieOptions } from "../utils/cookies.js";
import { publicBaseUrl } from "../utils/public-url.js";

const generateAccessAndRefreshTokens=async(userId)=>{
    try {
        const user=await User.findById(userId);
        const accessToken=user.generateAccessToken();
        const refreshToken=user.generateRefreshToken();
        
        user.refreshToken=refreshToken;
    
        await user.save({validateBeforeSave:false});
        return {accessToken,refreshToken};
    } catch (error) {
        throw new Apierror(500,"Something went wrong while generating access token")
    }
}


const registerUser=asyncHandler(async (req,res)=>{
    const {username,email,password}=req.body;
    const fullName=req.body.fullName ?? req.body.fullname;

    const existingUser=await User.findOne({
        $or:[{username},{email}]
    })

    if(existingUser){
        throw new Apierror(409,"User with username or email already existed!!!")
    }

    const newUser=await User.create({
        email,
        username,
        password,
        fullName,
        isEmailVerified:false
    })

    const {unHashedToken,hashedToken,tokenExpiry}=newUser.generateTemporaryToken();
    newUser.emailVerificationToken=hashedToken;
    newUser.emailVerificationExpiry=tokenExpiry;

    await newUser.save({validateBeforeSave:false});

    const mailSent=await sendEmail({
        email:newUser?.email,
        subject:"Please verify your email",
        mailgenContent:emailVerificationMailGen(newUser?.username,
            `${publicBaseUrl(req)}/api/v1/auth/verify-email/${unHashedToken}`
        )
    })

    const createdUser=await User.findById(newUser._id).select(PRIVATE_USER_FIELDS)

    if(!createdUser){
        throw new Apierror(500,"Something went wrong while registering a new user.")
    }

    return res.status(201).json(
        new ApiResponse(
            200,
            {user:createdUser},
            mailSent
                ? "user registered succesfully and verification email has been sent on your email"
                : "user registered, but the verification email could not be sent. Log in and ask for it again."
        )
    )
})


const loginUser=asyncHandler(async (req,res)=> {
    const {username,email,password}=req.body;

    const existingUser=await User.findOne({
        $or:[email && {email},username && {username}].filter(Boolean)
    })
    //one message for both cases, so nobody can probe which accounts exist
    if(!existingUser || !(await existingUser.isPasswordCorrect(password))){
        throw new Apierror(401,"Invalid credentials");
    }

    const {accessToken,refreshToken}=await generateAccessAndRefreshTokens(existingUser._id)

    const loggedInUser=await User.findById(existingUser._id).select(PRIVATE_USER_FIELDS);

    return res
        .status(200)
        .cookie("accessToken",accessToken,cookieOptions())
        .cookie("refreshToken",refreshToken,cookieOptions())
        .json(new ApiResponse(200,{user:loggedInUser,accessToken,refreshToken},"user logged in successfully"));
})


const logoutUser=asyncHandler(async (req,res)=>{
    await User.findByIdAndUpdate(req.user._id,{$set:{refreshToken:""}});

    return res
            .status(200)
            .clearCookie("accessToken",cookieOptions())
            .clearCookie("refreshToken",cookieOptions())
            .json(new ApiResponse(200,{},"User logged Out Successfully."))
})

const getCurrentUser=asyncHandler(async (req,res)=>{
    return res
        .status(200)
        .json(
            new ApiResponse(200,req.user,"Current User fetched Successfully")
        )
})

const verifyEmail=asyncHandler(async (req,res)=>{
    const {verificationToken}=req.params;

    if(!verificationToken){
        throw new Apierror(400,"Email verification token is missing");
    }

    let hashedToken=crypto.createHash('sha256').update(verificationToken).digest('hex');

    const user=await User.findOne({
        emailVerificationToken:hashedToken,
        emailVerificationExpiry:{$gt:Date.now()}
    })

    if(!user){
        throw new Apierror(400,"token is invalid or expired"); 
    }

    user.emailVerificationToken=undefined;
    user.emailVerificationExpiry=undefined;
    user.isEmailVerified=true;
    await user.save({validateBeforeSave:false})

    return res.status(200).json(new ApiResponse(200,{isEmailVerified:true},"Email verification is successful"))
})

const resendEmailVerification=asyncHandler(async (req,res)=>{
    const existingUser=await User.findById(req.user?._id);

    if(!existingUser){
        throw new Apierror(404,"User does not exist");
    }

    if(existingUser.isEmailVerified){
        throw new Apierror(409,"Email is already verified")
    }

    const {unHashedToken,hashedToken,tokenExpiry}=existingUser.generateTemporaryToken();
    existingUser.emailVerificationToken=hashedToken;
    existingUser.emailVerificationExpiry=tokenExpiry;

    await existingUser.save({validateBeforeSave:false});

    const mailSent=await sendEmail({
        email:existingUser?.email,
        subject:"Please verify your email",
        mailgenContent:emailVerificationMailGen(existingUser?.username,
            `${publicBaseUrl(req)}/api/v1/auth/verify-email/${unHashedToken}`
        )
    })

    if(!mailSent){
        throw new Apierror(502,"The email could not be sent. Try again later.")
    }

    return res.status(200).json(new ApiResponse(200,{},"Mail has been sent to your email, Please verify it."));
})

const refreshExistingRefreshToken=asyncHandler(async (req,res)=>{
    const existingRefreshToken=req.cookies?.refreshToken || req.body?.refreshToken;

    if(!existingRefreshToken){
        throw new Apierror(401, "Unauthorized access")
    }

    let decodedRefreshToken;
    try {
        decodedRefreshToken=jwt.verify(existingRefreshToken,process.env.REFRESH_TOKEN_SECRET)
    } catch (error) {
        throw new Apierror(401,"Invalid refresh token")
    }

    const existingUser=await User.findById(decodedRefreshToken?._id);

    if(!existingUser){
        throw new Apierror(401,"Invalid refresh token")
    }

    if(existingRefreshToken!==existingUser?.refreshToken){
        throw new Apierror(401,"refresh token is expired")
    }

    const {accessToken,refreshToken}=await generateAccessAndRefreshTokens(existingUser._id);

    return res.status(200).cookie("accessToken",accessToken,cookieOptions()).cookie("refreshToken",refreshToken,cookieOptions()).json(new ApiResponse(200,{accessToken,refreshToken},"access token refreshed"))
})

const forgotPasswordRequest=asyncHandler(async (req,res)=>{
    const {email}=req.body;
    //the same answer whether or not the account exists, so emails cannot be probed
    const reply=()=>res.status(200).json(new ApiResponse(200,{},"If that account exists, a password reset email has been sent to it"))

    const existingUser=await User.findOne({email});

    if(!existingUser){
        return reply()
    }

    const {unHashedToken,hashedToken,tokenExpiry}=existingUser.generateTemporaryToken();

    existingUser.forgotPasswordToken=hashedToken;
    existingUser.forgotPasswordExpiry=tokenExpiry;

    await existingUser.save({validateBeforeSave:false})

    await sendEmail({
        email:existingUser?.email,
        subject: "Password Reset",
        mailgenContent:forgotPasswordMailGen(
            existingUser.username,
            `${process.env.FORGOT_PASSWORD_REDIRECT_URL}/${unHashedToken}`,
        )
    })

    return reply()
})

const resetForgotPassword=asyncHandler(async (req,res)=>{
    const {resetToken}=req.params;
    const {newPassword}=req.body;

    let hashedToken=crypto.createHash("sha256").update(resetToken).digest('hex')

    let existingUser=await User.findOne({
        forgotPasswordToken:hashedToken,
        forgotPasswordExpiry:{$gt:Date.now()}
    })

    if(!existingUser){
        throw new Apierror(400,"Token is invalid or expired")
    }

    existingUser.forgotPasswordExpiry=undefined;
    existingUser.forgotPasswordToken=undefined;

    existingUser.password=newPassword;
    //anyone signed in with the old password is signed out
    existingUser.refreshToken=undefined;

    await existingUser.save({validateBeforeSave:false});

    return res.status(200).json(new ApiResponse(200,{},"password reset successfully"));
})

const changeCurrentPassword=asyncHandler(async (req,res)=>{
    const {oldPassword,newPassword}=req.body;

    const existingUser=await User.findById(req.user?._id);

    const isPasswordCorrect=await existingUser.isPasswordCorrect(oldPassword);

    if(!isPasswordCorrect){
        throw new Apierror(400,"Old Password entered is Incorrect.")
    }

    existingUser.password=newPassword;
    //other devices must sign in again with the new password
    existingUser.refreshToken=undefined;
    await existingUser.save({validateBeforeSave:false});

    return res.status(200).json(new ApiResponse(200,{},"Password Changed Successfully."));
})


export {registerUser,loginUser,logoutUser,getCurrentUser,verifyEmail, resendEmailVerification,refreshExistingRefreshToken,forgotPasswordRequest,resetForgotPassword,changeCurrentPassword}