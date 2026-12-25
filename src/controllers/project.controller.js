import { User } from "../models/user.models.js";
import { Project } from "../models/project.models.js";
import { ProjectMember } from "../models/projectmember.models.js";
import { Task } from "../models/task.models.js";
import { SubTask } from "../models/subtask.models.js";
import { ProjectNote } from "../models/note.models.js";
import asyncHandler from "../utils/async-handler.js";
import ApiResponse from "../utils/api-response.js";
import Apierror from "../utils/api-error.js";
import mongoose from "mongoose";
import { AvailableUserRole, UserRolesEnum } from "../utils/constants.js";

//a project must always keep at least one admin
const assertNotLastAdmin=async (member)=>{
    if(member.role!==UserRolesEnum.ADMIN) return;
    const admins=await ProjectMember.countDocuments({project:member.project,role:UserRolesEnum.ADMIN})
    if(admins<=1){
        throw new Apierror(400,"A project must keep at least one admin")
    }
}

const getProjects=asyncHandler(async (req,res)=> {
    const projects=await ProjectMember.aggregate([
        {
            $match:{
                user:new mongoose.Types.ObjectId(req.user._id),
            },
        },
        {
            $lookup:{
                from:'projects',        // Directly looks into the database, not the schema 
                localField:'project',
                foreignField:'_id',
                as:'project',
                pipeline:[
                    {
                        $lookup:{
                            from:'projectmembers',
                            localField:'_id',
                            foreignField:'project',
                            as:'projectmembers'
                        }
                    },
                    {
                        $addFields:{
                            members:{
                                $size:"$projectmembers",
                            }
                        }
                    }
                ]
            }
        },
        {
            $unwind:"$project"
        },
        {
            $project:{
                project:{
                    _id:1,
                    name:1,
                    description:1,
                    members:1,
                    createdAt:1,
                    createdBy:1,
                },
                role:1,
                _id:0
            }
        }
    ])
    return res.status(200).json(new ApiResponse(200,projects,"Projects fetched successfully."))
})

const getProjectById=asyncHandler(async (req,res)=> {
    const {projectId}=req.params;

    const project=await Project.findById(projectId);

    if(!project){
        throw new Apierror(404,"Project not found");
    }

    return res.status(200).json(new ApiResponse(200,project,"Project fetched successfully"));
})

const createProject=asyncHandler(async (req,res)=> {
    const {name,description}=req.body;

    const project=await Project.create({
        name,
        description,
        createdBy:new mongoose.Types.ObjectId(req.user._id)
    })

    await ProjectMember.create({
        user:new mongoose.Types.ObjectId(req.user._id),
        project:new mongoose.Types.ObjectId(project._id),
        role:UserRolesEnum.ADMIN
    })

    return res.status(201).json(new ApiResponse(201,project,"Project created Successfully"))
})

const updateProject=asyncHandler(async (req,res)=> {
    const {name,description}=req.body;
    const {projectId}=req.params;

    const project=await Project.findByIdAndUpdate(
        projectId,
        {
            name,
            description,
        },
        {returnDocument:'after'}
    )

    if(!project){
        throw new Apierror(404,"Project not found!!!");
    }
    
    return res.status(200).json(new ApiResponse(200,project,"Project updated Successfully.")); 
})

const deleteProject=asyncHandler(async (req,res)=> {
    const {projectId}=req.params;
    
    const project=await Project.findByIdAndDelete(projectId);

    if(!project){
        throw new Apierror(404,"Project not found!!!");
    }

    //remove everything that belonged to the project
    const taskIds=await Task.find({project:projectId}).distinct("_id");
    await Promise.all([
        SubTask.deleteMany({task:{$in:taskIds}}),
        Task.deleteMany({project:projectId}),
        ProjectNote.deleteMany({project:projectId}),
        ProjectMember.deleteMany({project:projectId}),
    ]);

    return res.status(200).json(new ApiResponse(200,project,"Project Deleted Successfully.")); 
})

const addMembersToProject=asyncHandler(async (req,res)=> {
    const {email,role}= req.body;
    const {projectId}= req.params;
    const user=await User.findOne({email})

    if(!user){
        throw new Apierror(404,"User does not exists");
    }

    const filter={
        user:new mongoose.Types.ObjectId(user._id),
        project:new mongoose.Types.ObjectId(projectId)
    }

    const existing=await ProjectMember.findOne(filter)
    if(existing && role!==existing.role){
        await assertNotLastAdmin(existing)
    }

    const member=await ProjectMember.findOneAndUpdate(
        filter,
        {role},
        {
            returnDocument:'after',
            upsert:true   //creates a document if it doesn't exists
        }
    )
    return res.status(201).json(new ApiResponse(201,member,"Project Member added successfully"))
})

const getProjectMembers=asyncHandler(async (req,res)=> {
    const {projectId} =req.params;
    const project=await Project.findById(projectId);

    if(!project){
        throw new Apierror(404,"Project not found");
    }

    const projectMembers=await ProjectMember.aggregate([
        {
            $match:{
                project: new mongoose.Types.ObjectId(projectId)
            }
        },
        {
            $lookup:{
                from:'users',
                localField:'user',
                foreignField:'_id',
                as:'user',
                pipeline:[
                    {
                        $project:{
                            _id:1,
                            username:1,
                            fullName:1,
                            avatar:1
                        }
                    }
                ]
            }
        },
        {
            $addFields:{
                user:{
                    $arrayElemAt:['$user',0]
                }
            }
        },
        {
            $project:{
                project:1,
                user:1,
                role:1,
                createdAt:1,
                updatedAt:1,
                _id:0,
            }
        }
    ])

    return res.status(200).json(new ApiResponse(200,projectMembers,"Project Members fetched successfully"))
})

const updateMemberRole=asyncHandler(async (req,res)=> {
    const {projectId,userId}=req.params;
    const {newRole}=req.body;

    if(!AvailableUserRole.includes(newRole)){
        throw new Apierror(400,"Invalid Role");
    }

    let projectMember=await ProjectMember.findOne({
        project:new mongoose.Types.ObjectId(projectId),
        user:new mongoose.Types.ObjectId(userId),
    })

    if(!projectMember){
        throw new Apierror(400,"Project member not found");
    }
    
    if(newRole!==projectMember.role){
        await assertNotLastAdmin(projectMember)
    }

    projectMember= await ProjectMember.findByIdAndUpdate(
        projectMember._id,
        {
            role:newRole,
        },
        {
            returnDocument:'after'
        }
    )
    if(!projectMember){
        throw new Apierror(400,"Project member not found");
    }

    return res.status(200).json(new ApiResponse(200,projectMember,"project member role updated Successfully"))
})

const deleteMember=asyncHandler(async (req,res)=> {
    const {projectId,userId}=req.params;

    let projectMember=await ProjectMember.findOne({
        project:new mongoose.Types.ObjectId(projectId),
        user:new mongoose.Types.ObjectId(userId),
    })

    if(!projectMember){
        throw new Apierror(400,"Project member not found");
    }
    
    await assertNotLastAdmin(projectMember)

    projectMember= await ProjectMember.findByIdAndDelete(
        projectMember._id,
    )

    if(!projectMember){
        throw new Apierror(400,"Project member not found");
    }

    return res.status(200).json(new ApiResponse(200,projectMember,"project member deleted Successfully"))
})

export {
    deleteMember,updateMemberRole,getProjectMembers,addMembersToProject,deleteProject,
    getProjects,getProjectById,createProject,updateProject
}