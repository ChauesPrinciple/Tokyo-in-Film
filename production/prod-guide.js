/* Production Decision Guide: Documentary Project
 * The whole group works through one tree together. Each decision names the
 * role that leads it and the roles that give input, using the four roles in
 * Choose Your Role below. Built on the H5P Production Guide (24672),
 * rewritten for the Documentary Project. */
(function () {
  function lead(role, input) {
    return "<p class=\"tif-lead\"><strong>" + role + "</strong> leads this decision" + (input ? ", with input from the " + input : "") + ".</p>";
  }

  /* A group filming both goes on to the recreations after the interview. */
  function afterInterview(state) { return state.both ? 20 : 30; }

  initScenario({
    title: "Production Decision Guide",
    subtitle: "Work through this guide together as a group before and during each shoot. Each decision names the role that leads it, but the whole group decides.",
    nodes: [
      {id:0, type:"text", title:"Your Documentary in Production",
       content:"<p>In production your group shoots the documentary footage and the 7 recreations. Aim for 10 times your runtime in footage, and record room tone everywhere you shoot. Clean interview sound matters more than pretty pictures.</p><p>A group of three takes the <strong>Cinematographer</strong>, the <strong>Camera Operator</strong> and the <strong>Director</strong>. A fourth member takes the <strong>Production Designer</strong>, the advanced role. Each decision below names the role that leads it, but the group decides together.</p>",
       next:1},

      {id:1, type:"branch", title:"Before you leave",
       question:lead("Director", "whole group") + "<p>Is access confirmed, and are the batteries charged and the cards empty?</p>",
       choices:[
         {text:"Yes. Access is confirmed and the equipment is ready.", next:2},
         {text:"Not yet.", next:2,
          feedback:"<p>The Director confirms access today: opening hours, any rules about tripods or filming inside, and the backup location. The Camera Operator charges every battery and empties every card the night before.</p>"}
       ]},

      {id:2, type:"branch", title:"Today's shoot",
       question:lead("Director", "Cinematographer") + "<p>What is the group filming today?</p>",
       choices:[
         {text:"An interview and the B-roll around it.", next:10},
         {text:"Recreations at the real locations.", next:20},
         {text:"Both: an interview and recreations on the same day.", next:10, set:{both:true}}
       ]},

      /* Interview day */
      {id:10, type:"branch", title:"Interview order",
       question:lead("Director", "Camera Operator") + "<p>The shop gives you 20 minutes. What does the group film first?</p>",
       choices:[
         {text:"The interview, then B-roll with the time left.", next:11,
          feedback:"<p>The interview is the hardest part to replace. Once you have it, the Camera Operator knows which cutaways to film.</p>"},
         {text:"B-roll first, then the interview.", next:11,
          feedback:"<p>If time runs out, the group leaves with pictures and no voice. Film what you cannot get again first.</p>"}
       ]},

      {id:11, type:"branch", title:"Camera positions",
       question:lead("Cinematographer", "Camera Operator") + "<p>The Director is about to start the interview. Where are the cameras?</p>",
       choices:[
         {text:"The Cinematographer holds the interview frame. The Camera Operator takes a second angle on the subject's hands and work.", next:12,
          feedback:"<p>A second angle gives the editor a way to cut inside an answer without a jump cut. Match settings on both cameras so the angles cut together.</p>"},
         {text:"One camera on the interview. The Camera Operator films B-roll outside at the same time.", next:12,
          feedback:"<p>This builds your footage count, but you lose the second angle, so the editor has only cutaways or jump cuts to shorten an answer. The Camera Operator listens back afterward to learn which cutaways the answers need.</p>"}
       ]},

      {id:12, type:"branch", title:"One-word answers",
       question:lead("Director") + "<p>The practitioner gives one-word answers. What does the Director do?</p>",
       choices:[
         {text:"Ask them to walk the group through what they are doing as they work.", next:13,
          feedback:"<p>People explain their work more easily when their hands are busy. You get the answer and the cutaway in the same take.</p>"},
         {text:"Switch to observation and drop the interview.", next:13,
          feedback:"<p>This can save the documentary if the subject is not comfortable on camera. The story will now rest on images and sound, so the Camera Operator shoots more details.</p>"}
       ]},

      {id:13, type:"branch", title:"Cutaways",
       question:lead("Camera Operator", "Director") + "<p>The subject says, \"I make the broth every morning.\" What does the Camera Operator film next?</p>",
       choices:[
         {text:"The broth: the pot, the steam, the ladle and the hands.", next:afterInterview,
          feedback:"<p>Correct. This is a cutaway. The editor lays it over the line so the viewer sees what the subject describes.</p>"},
         {text:"A wide shot of the whole kitchen.", next:afterInterview,
          feedback:"<p>A wide shot is useful as an establishing shot, but it does not show the broth. Film the detail the words name.</p>"}
       ]},

      /* Recreation day */
      {id:20, type:"branch", title:"Changed location",
       question:lead("Cinematographer", "Director") + "<p>You reach a recreation spot, and a building in the original frame is gone. What does the group do?</p>",
       choices:[
         {text:"Match what is left: the same camera height, angle and focal length.", next:21,
          feedback:"<p>This keeps the composition. The Director notes what changed for the Shot-Match Sheet.</p>"},
         {text:"Move until the remaining elements line up the same way.", next:21,
          feedback:"<p>This works if the layers and leading lines still match the original. Note the new camera position so the group can find it again.</p>"},
         {text:"Skip it and film a replacement recreation.", next:21,
          feedback:"<p>You still need 7. The replacement has to come from the film list and be filmed on this trip or the next.</p>"}
       ]},

      {id:21, type:"branch", title:"Crowd",
       question:lead("Cinematographer", "Camera Operator") + "<p>A crowd fills the recreation frame. What does the group do?</p>",
       choices:[
         {text:"Wait for a gap. The Camera Operator films B-roll of the crowd meanwhile.", next:22,
          feedback:"<p>Crowds move in waves at stations and crossings, and the wait still adds footage.</p>"},
         {text:"Move to the backup spot on the shot list.", next:22,
          feedback:"<p>This is what the backup is for. Come back to the first spot at the end of the day if there is time.</p>"},
         {text:"Reframe tighter to cut the crowd out.", next:22,
          feedback:"<p>A tighter frame may lose the elements that make it read as the original. Check the list of what must stay in frame first.</p>"}
       ]},

      {id:22, type:"branch", title:"Shot-Match notes",
       question:lead("Cinematographer") + "<p>Before the group leaves the spot, what do you record for the Shot-Match Sheet?</p>",
       choices:[
         {text:"The focal length, camera height, light direction and time of day.", next:30,
          feedback:"<p>Correct. The Shot-Match Sheet asks for all four. They are easy to write down now and impossible to recover later.</p>"},
         {text:"Nothing. The footage shows everything.", next:30,
          feedback:"<p>The footage shows the frame, but not the focal length or the camera height. Write them down before you move the tripod.</p>"}
       ]},

      /* Every shoot */
      {id:30, type:"branch", title:"Bystander audio",
       question:lead("Director", "Camera Operator") + "<p>Playing back a clip, you can clearly hear a bystander's conversation. What does the group do?</p>",
       choices:[
         {text:"Do not use that audio. Record the shot again or replace the sound with room tone.", next:31,
          feedback:"<p>Correct. Identifiable bystander voices should not go into the documentary without their consent.</p>"},
         {text:"Keep it. It adds atmosphere.", next:31,
          feedback:"<p>That person did not agree to be in your film. Replace the audio or record the shot again.</p>"}
       ]},

      {id:31, type:"branch", title:"Room tone",
       question:lead("Camera Operator") + "<p>When do you record room tone?</p>",
       choices:[
         {text:"At every location, 30 seconds with everyone silent, before the group leaves.", next:32,
          feedback:"<p>Correct. Room tone fills gaps in the edit and smooths cuts between takes. It has to come from the same place at the same time.</p>"},
         {text:"Later, somewhere quiet.", next:32,
          feedback:"<p>Room tone from a different place will not match. Record it on location before you pack up.</p>"}
       ]},

      {id:32, type:"branch", title:"Footage count",
       question:lead("Director", "whole group") + "<p>The 3:00 cut needs about 30 minutes of footage. After the first day you have 12. What does the group do?</p>",
       choices:[
         {text:"Plan more details, routes and people at work for the next shoot.", next:33,
          feedback:"<p>Most of an editor's choices come from B-roll. Short clips of details and movement add up fast.</p>"},
         {text:"Let each clip run longer next time.", next:33,
          feedback:"<p>Long clips of the same frame add minutes but not choices. The editor needs different shots, not longer ones.</p>"}
       ]},

      {id:33, type:"branch", title:"Group size",
       question:"<p>Does your group have a fourth member taking the Production Designer role?</p>",
       choices:[
         {text:"Yes. We are a group of four.", next:40},
         {text:"No. We are a group of three.", next:43}
       ]},

      {id:40, type:"branch", title:"Identity of the place",
       question:lead("Production Designer", "Cinematographer") + "<p>What tells the viewer this is your place or your craft?</p>",
       choices:[
         {text:"The specific details: signage, tools, materials and uniforms.", next:41,
          feedback:"<p>Correct. The Production Designer lists them, and the camera team films each one.</p>"},
         {text:"The wide shots. They show everything.", next:41,
          feedback:"<p>Wide shots show the space, but details are what a viewer remembers. Plan close shots of what makes this place different.</p>"}
       ]},

      {id:41, type:"branch", title:"Dressing the frame",
       question:lead("Production Designer", "Director") + "<p>A pile of boxes sits in front of the counter in the interview frame. What does the group do?</p>",
       choices:[
         {text:"Ask the owner before moving anything, and put it back after.", next:42,
          feedback:"<p>Correct. It is their space. Note anything you moved so continuity holds between takes.</p>"},
         {text:"Leave it and reframe so the boxes do not block the subject.", next:42,
          feedback:"<p>This is a fair documentary choice: film the space as you find it.</p>"}
       ]},

      {id:42, type:"branch", title:"Staging two people",
       question:lead("Production Designer", "Director") + "<p>Two people will talk on camera together. How do you place them?</p>",
       choices:[
         {text:"In a shape the viewer can read in one wide frame, such as a triangle with the work counter.", next:43,
          feedback:"<p>A clear shape lets a wide shot show the relationship without cutting to close-ups.</p>"},
         {text:"Side by side, facing the camera.", next:43,
          feedback:"<p>Simple to film, but it flattens the scene. Give them something to look at or work on between them.</p>"}
       ]},

      {id:43, type:"branch", title:"Helping another group",
       question:lead("Director", "whole group") + "<p>Each student must help another group's documentary for at least two hours. What does each of you keep as proof?</p>",
       choices:[
         {text:"Photos on their set and a short log of what you did.", next:49,
          feedback:"<p>This is what the submission asks for. Write the log the same day.</p>"},
         {text:"Nothing. The other group can confirm it.", next:49,
          feedback:"<p>Proof is part of your submission. Take a photo and write two or three lines about your role.</p>"}
       ]},

      {id:49, type:"text", title:"Next Steps",
       content:"<p>The group delivers dailies and B-roll, named so the editor can find them, plus room tone from every location and notes for each Shot-Match Sheet.</p><p>Each member also completes the in-class assignment for their role under Choose Your Role below: Cinematographer, <strong>Stock Footage</strong>; Camera Operator, <strong>Railways</strong>; Director, <strong>Choreography</strong>; Production Designer, <strong>Miniatures</strong>.</p><p>Plan your cutaways with the <a href=\"https://docs.google.com/forms/d/e/1FAIpQLSd_2DhvVGsuGCVf3Wk7E84PXCZS6H9kuM_3LKkzDQqQ2Kx5CQ/viewform\" target=\"_blank\" rel=\"noopener\">B-Roll Worksheet</a>.</p><p>Log the location audio you recorded in the <a href=\"https://docs.google.com/forms/d/e/1FAIpQLSeYTqSGYgxHJX4edkuBJbur7Fe3BuV0Vbq1M7NvZx3_Lap6wg/viewform\" target=\"_blank\" rel=\"noopener\">Location Sound Log worksheet</a>.</p>",
       next:-1}
    ]
  }, "scenario-prod");
})();
