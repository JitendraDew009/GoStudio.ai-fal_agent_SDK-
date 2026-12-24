# Product Studio — Product Engineering Assignment

**By Jitendra Dewangan**

## User Problem

Small online sellers need attractive product advertisements but may not have the time, design expertise, or resources to create them. Product Studio helps a seller upload a product photo, describe a marketing goal in natural language, and receive an image they can refine and download.

## Version 1: What I built and why

I focused on a complete image workflow rather than trying to support every media format.

- **Conversational creative assistant:** The fal Agent SDK helps users clarify their ideas and refine the creative brief without requiring technical prompting expertise.
- **Product images and campaign formats:** Sellers can use their own product photos and select an appropriate advertising format.
- **Approval and progress:** Explicit approval protects the user's control, while progress states make generation understandable.
- **Version comparison and export:** Users can compare, refine and download their preferred result without starting over.
- **Persistent projects:** Private Supabase storage enables project and image recovery across browser sessions. The application is deployed on Vercel.

## Version 2: What I would build next

1. Deeper Agent SDK orchestration for unified generation, approvals and recovery.
2. Video generation and editing when authorized model access is available.
3. Brand kits and reusable creative recipes for consistent campaigns.
4. Model selection, clearer cost estimates and separate chat usage limits.
5. Individual user accounts and independent project workspaces.

I chose to defer these features to prioritize a reliable image workflow, consistent with the image-only candidate access provided for the assignment.

## Engineering decisions and lessons learned

I use the fal Agent SDK for creative conversation and selected fal image endpoints for approved generation. The separate generation path makes it easier to track provider requests, prevent duplicate submissions, and enforce a rolling request limit. Supabase provides durable project and job storage because browser-local storage and serverless files alone are insufficient for reliable cross-browser recovery.

I learned that a usable AI product requires more than a model call: clear approvals, predictable failure handling, recoverable results and explicit cost controls matter just as much. I tested real image generation and refinement in Preview and verified production login, persistent projects, and quota enforcement.

My main takeaway is that shipping one complete, understandable workflow is more valuable than adding features users cannot reliably finish.
