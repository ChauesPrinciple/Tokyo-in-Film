/* Pre-Production Decision Guide: Documentary Project
 * The whole group works through one tree together. Each decision names the
 * role that leads it and the roles that give input, using the four roles in
 * Choose Your Role below. Built on the H5P Pre-Production Guide (24655),
 * rewritten for the Documentary Project. */
(function () {
  function lead(role, input) {
    return "<p class=\"tif-lead\"><strong>" + role + "</strong> leads this decision" + (input ? ", with input from the " + input : "") + ".</p>";
  }

  function nextSteps(state) { return state.observation ? 18 : 19; }

  const NEXT_STEPS = "<p>Each member also completes the in-class assignment for their role under Choose Your Role below: Writer, <strong>Script</strong>; Storyboard Artist, <strong>Storyboard</strong>; Script Supervisor, <strong>Shot List</strong>; Animator, <strong>Animatic</strong>.</p><p>To plan one recreation in full detail, use the <a href=\"https://docs.google.com/forms/d/e/1FAIpQLSfZ7S9ZfOiqrDkX9QqxTNU9YgQbLdd7eUwOh8g55ptUwFRSag/viewform\" target=\"_blank\" rel=\"noopener\">Pilgrimage Stills worksheet</a>. To plan the shots, time and access for one location, use the <a href=\"https://docs.google.com/forms/d/e/1FAIpQLSd_DoQ4njGQHtY0SF-SrJGwTMXuHYBnB-8nhMInjp46FX-a0Q/viewform\" target=\"_blank\" rel=\"noopener\">Location Mini-Doc Shot List worksheet</a>.</p>";

  initScenario({
    title: "Pre-Production Decision Guide",
    subtitle: "Work through this guide together as a group. Each decision names the role that leads it, but the whole group decides.",
    nodes: [
      {id:0, type:"text", title:"Your Documentary in Pre-Production",
       content:"<p>Your group of three or four is making a short documentary about a place or a craft in Tokyo. By the end of pre-production the group needs three things: a pitch your instructor approves, a shot list with your 7 recreations clearly flagged, and interview questions if you use interviews or voiceover.</p><p>Agree on roles before you start. A group of three takes the <strong>Writer</strong>, the <strong>Storyboard Artist</strong> and the <strong>Script Supervisor</strong>. A fourth member takes the <strong>Animator</strong>, the advanced role. Each decision below names the role that leads it, but the group decides together.</p>",
       next:1},

      {id:1, type:"branch", title:"Subject",
       question:lead("Writer", "whole group") + "<p>Is your group documenting a place or a craft?</p>",
       choices:[
         {text:"A place: a neighborhood, shop, station, shrine or street.", next:2,
          feedback:"<p>A place is always there, but check access anyway: opening hours, rules about tripods or filming inside, and permission from any shop or shrine you film in. The hard part is giving the viewer a reason to care.</p>"},
         {text:"A craft: tate, taido, voice acting, ramen or sushi making.", next:3,
          feedback:"<p>A craft needs a practitioner who agrees to be filmed. Your instructor cannot greenlight the project without that access.</p>"}
       ]},

      {id:2, type:"branch", title:"Story order",
       question:lead("Writer", "Script Supervisor") + "<p>What order will your documentary about the place follow?</p>",
       choices:[
         {text:"A walk through the place from one end to the other.", next:5,
          feedback:"<p>A walk gives the viewer a clear sense of geography. Plan a start point and an end point that pass your strongest locations.</p>"},
         {text:"A contrast: quiet and busy, old and new, or day and night.", next:5,
          feedback:"<p>A contrast makes a clear point, but it doubles your shooting. The Script Supervisor needs the same location on the schedule at two different times.</p>"}
       ]},

      {id:3, type:"branch", title:"Access",
       question:lead("Writer", "whole group") + "<p>Has the practitioner agreed to be filmed, on a date you know?</p>",
       choices:[
         {text:"Yes. We have a date, a time and permission to film.", next:5,
          feedback:"<p>Put the date, the time and anything you may not film in the pitch. Your story can follow one day in the craft, from opening to closing.</p>"},
         {text:"Not yet.", next:4}
       ]},

      {id:4, type:"branch", title:"Pitch returned",
       question:lead("Writer", "whole group") + "<p>You pitch anyway, and your instructor returns it: the subject has not confirmed access. What does the group do?</p>",
       choices:[
         {text:"Confirm access with the practitioner, then pitch again.", next:5,
          feedback:"<p>This keeps your subject. Ask for a specific date and time, and ask what you may and may not film.</p>"},
         {text:"Switch to a place, using a public location.", next:2,
          feedback:"<p>A public place is often easier to arrange, but still check the filming rules for that location. Rewrite the pitch and check that your recreations still fit the new subject.</p>"}
       ]},

      {id:5, type:"branch", title:"Voice",
       question:lead("Writer", "Script Supervisor") + "<p>How will your documentary tell its story?</p>",
       choices:[
         {text:"Interviews with the people who live or work there.", next:6,
          feedback:"<p>Interviews give you a voice that can explain the place or the craft. They also need clean sound and questions that lead to stories.</p>"},
         {text:"A voiceover written and recorded by the group.", next:7,
          feedback:"<p>A voiceover gives you control, and you can record it in a quiet room. Keep it short and factual. A viewer trusts what they see more than what a narrator says.</p>"},
         {text:"Observation only, with no one speaking to the camera.", next:7, set:{observation:true},
          feedback:"<p>Observation asks the most of your images and sound. Every shot has to carry meaning without explanation, so the shot list needs strong routines a viewer can follow.</p>"}
       ]},

      {id:6, type:"branch", title:"Interview questions",
       question:lead("Writer", "Script Supervisor") + "<p>Which interview question is most likely to give the editor usable footage?</p>",
       choices:[
         {text:"\"Do you like making ramen?\" or \"Do you like this place?\"", next:7,
          feedback:"<p>This invites a yes or a no, and a one-word answer is hard to cut into a story. Ask questions that make the person describe or explain.</p>"},
         {text:"\"How long have you worked here?\"", next:7,
          feedback:"<p>This gives a useful fact, but only a short one. Keep it as a warm-up, then move to questions that invite a story.</p>"},
         {text:"\"Walk me through the first hour of your morning here.\"", next:7,
          feedback:"<p>This is the strongest choice. It asks for a sequence the person knows well, and it tells the Script Supervisor exactly which cutaways to put on the shot list.</p>"}
       ]},

      {id:7, type:"branch", title:"Recreation sources",
       question:lead("Storyboard Artist", "Writer") + "<p>Your documentary needs at least 7 shot recreations from the 2026 film list. Where does the group start?</p>",
       choices:[
         {text:"With films whose shots match our subject, such as Ramen Heads and Tampopo for a food craft.", next:8,
          feedback:"<p>This is the strongest start. A recreation should do the same work in your documentary that it did in its film. Check the Where to Steal From list on the Documentary Project page.</p>"},
         {text:"With the most famous shots on the list.", next:8,
          feedback:"<p>A famous shot may not fit your subject, and a recreation that does no work in your story reads as decoration. Choose shots for what they do.</p>"}
       ]},

      {id:8, type:"branch", title:"Establishing shots",
       question:lead("Storyboard Artist") + "<p>At least 2 of the recreations must be establishing shots. Which frame works as one?</p>",
       choices:[
         {text:"The wide shot of the Suga Shrine stairs from Your Name.", next:9,
          feedback:"<p>Correct. A wide shot of a real, findable place tells the viewer where they are.</p>"},
         {text:"A close-up of noodles being lifted from a bowl in Tampopo.", next:9,
          feedback:"<p>This is B-roll: a cut-in on a detail. You need at least 2 of those too, but it cannot establish a location.</p>"},
         {text:"A close-up of a character's face.", next:9,
          feedback:"<p>A face tells the viewer how someone feels, but not where they are. Establishing shots show the space first.</p>"}
       ]},

      {id:9, type:"branch", title:"Changed location",
       question:lead("Storyboard Artist", "Script Supervisor") + "<p>Scouting online, you find that the real location has changed since the film was made. What does the group do?</p>",
       choices:[
         {text:"Keep the frame and match what is left: the same camera height, angle and lens.", next:10,
          feedback:"<p>The Storyboard Artist lists the 3 to 5 elements that must stay in frame. Note what changed on the Shot-Match Sheet so your instructor can see the decision.</p>"},
         {text:"Use a nearby location with the same composition.", next:10,
          feedback:"<p>An adapted location works if the composition matches: the same thirds, leading lines and layers. The Script Supervisor adds the new location to the schedule.</p>"},
         {text:"Drop the frame and pick another from the list.", next:8,
          feedback:"<p>Reasonable if nothing in the frame survives. Pick the new frame now and check it against your establishing and B-roll counts.</p>"}
       ]},

      {id:10, type:"branch", title:"Flagging the shot list",
       question:lead("Script Supervisor", "Storyboard Artist") + "<p>How do you mark the 7 recreations on the shot list?</p>",
       choices:[
         {text:"Flag each one with the film title, the timestamp and its type: establishing or B-roll.", next:11,
          feedback:"<p>This is what the deliverable asks for. Anyone on the crew can see which shots are recreations and what each must match.</p>"},
         {text:"Keep them on a separate list.", next:11,
          feedback:"<p>A separate list is easy to leave behind on shoot day. Flag the recreations on the shot list itself.</p>"}
       ]},

      {id:11, type:"branch", title:"Coverage",
       question:lead("Script Supervisor", "Writer") + "<p>Besides the recreations, what coverage does each location need?</p>",
       choices:[
         {text:"An establishing shot, the route between places, close details and people at work.", next:12,
          feedback:"<p>This is the coverage an editor needs. If you have interviews, the Writer adds the cutaways the answers will call for.</p>"},
         {text:"Only the recreations.", next:12,
          feedback:"<p>Seven shots will not fill a 3:00 documentary. Aim for 10 times your runtime in footage, with cutaways, details and transitions around the recreations.</p>"}
       ]},

      {id:12, type:"branch", title:"Schedule",
       question:lead("Script Supervisor", "whole group") + "<p>One location is a busy station. When do you schedule it, and what is the backup?</p>",
       choices:[
         {text:"Early morning before the rush, with a backup location and time on the shot list.", next:13,
          feedback:"<p>Fewer people means easier framing and cleaner sound, and the backup is decided while there is time to check it.</p>"},
         {text:"Rush hour, because the crowd is the point.", next:13,
          feedback:"<p>This works if the crowd is your subject. Plan fixed camera positions that do not block anyone, and expect more noise in the audio.</p>"},
         {text:"Whenever the group is free, and decide the backup on the day.", next:13,
          feedback:"<p>The time of day changes the light, the crowd and the sound, and a backup decided on location can cost the whole day. Choose both now.</p>"}
       ]},

      {id:13, type:"branch", title:"Group size",
       question:"<p>Does your group have a fourth member taking the Animator role?</p>",
       choices:[
         {text:"Yes. We are a group of four.", next:14},
         {text:"No. We are a group of three.", next:nextSteps}
       ]},

      {id:14, type:"branch", title:"Animatic timing",
       question:lead("Animator", "Script Supervisor") + "<p>In the 1:30 cut, how long should an establishing shot hold?</p>",
       choices:[
         {text:"About 2 to 4 seconds.", next:15,
          feedback:"<p>Long enough to read the space and short enough to keep a 1:30 cut moving. Test it in the animatic.</p>"},
         {text:"About 10 seconds.", next:15,
          feedback:"<p>Ten seconds is more than a tenth of the short cut. Hold that long only if something changes inside the frame.</p>"}
       ]},

      {id:15, type:"branch", title:"Animatic length",
       question:lead("Animator", "whole group") + "<p>The timed animatic for the short cut runs 2:10. The cut must end at 1:30. What does the group do?</p>",
       choices:[
         {text:"Remove one section and keep the strongest moments intact.", next:nextSteps,
          feedback:"<p>This is the decision the two-cut project teaches. The Script Supervisor takes any shot you no longer need off the shot list.</p>"},
         {text:"Leave it for the editor to fix.", next:nextSteps,
          feedback:"<p>The animatic exists to find this problem early, while the group can still change the shot list. Solve it now.</p>"}
       ]},

      /* Groups filming observation only have no interview questions to deliver. */
      {id:18, type:"text", title:"Next Steps",
       content:"<p>The group delivers the approved pitch and the shot list with the 7 recreations flagged.</p>" + NEXT_STEPS,
       next:-1},

      {id:19, type:"text", title:"Next Steps",
       content:"<p>The group delivers the approved pitch, the shot list with the 7 recreations flagged, and the interview questions.</p>" + NEXT_STEPS,
       next:-1}
    ]
  }, "scenario-pre");
})();
