/* Post-Production Decision Guide: Documentary Project
 * The whole group works through one tree together. Each decision names the
 * role that leads it and the roles that give input, using the four roles in
 * Choose Your Role below. Built on the H5P Post-Production Guide (24675),
 * rewritten for the Documentary Project. */
(function () {
  function lead(role, input) {
    return "<p class=\"tif-lead\"><strong>" + role + "</strong> leads this decision" + (input ? ", with input from the " + input : "") + ".</p>";
  }

  initScenario({
    title: "Post-Production Decision Guide",
    subtitle: "Work through this guide together as a group while you edit. Each decision names the role that leads it, but the whole group decides.",
    nodes: [
      {id:0, type:"text", title:"Your Documentary in Post-Production",
       content:"<p>In post-production your group builds the 3:00 cut first, with titles and credits, then compresses the same story into a 1:30 cut that stands alone. You also finish the 7 Shot-Match Sheets and a self-evaluation that names the editing techniques you used and why.</p><p>A group of three takes the <strong>Editor</strong>, the <strong>Sound Designer</strong> and the <strong>Colorist</strong>. A fourth member takes the <strong>VFX Artist</strong>, the advanced role. Each decision below names the role that leads it, but the group decides together.</p>",
       next:1},

      {id:1, type:"branch", title:"Project settings",
       question:lead("Editor") + "<p>The footage is in. How do you set up the project?</p>",
       choices:[
         {text:"Match the timeline to the footage we shot: the same frame rate and resolution.", next:2,
          feedback:"<p>Correct. The frame rate belongs to the camera. A timeline that matches the source plays back cleanly.</p>"},
         {text:"Set the timeline to 60 frames per second so it looks smoother.", next:2,
          feedback:"<p>If you shot at a different frame rate, the software has to invent or throw away frames, and the footage will stutter. Match the timeline to what you shot.</p>"}
       ]},

      {id:2, type:"branch", title:"Opening image",
       question:lead("Editor", "whole group") + "<p>What is the first image of the 3:00 cut?</p>",
       choices:[
         {text:"An establishing recreation that shows where we are.", next:4,
          feedback:"<p>This orients the viewer at once and puts one of your recreations to work.</p>"},
         {text:"The interview subject talking.", next:3,
          feedback:"<p>A talking head gives the viewer a voice but no place.</p>"}
       ]},

      {id:3, type:"branch", title:"Opening sound",
       question:lead("Sound Designer", "Editor") + "<p>You want the subject's voice in the opening but not their face. How do you do it?</p>",
       choices:[
         {text:"A J cut: start the interview audio under the establishing shot, then cut to the subject.", next:4,
          feedback:"<p>The viewer hears the person before seeing them and is already in the place. Name the J cut in your self-evaluation.</p>"},
         {text:"Open on the subject anyway.", next:4,
          feedback:"<p>It works, but the viewer starts without a place. Try the J cut and compare.</p>"}
       ]},

      {id:4, type:"branch", title:"Long answer",
       question:lead("Editor", "Sound Designer") + "<p>One interview answer runs 50 seconds, and only parts of it are useful. What do you do?</p>",
       choices:[
         {text:"Cut it down and cover the cuts with cutaways.", next:5,
          feedback:"<p>Correct. A cutaway over the audio hides the edit and shows the viewer what the subject describes. The Sound Designer smooths the audio across each cut.</p>"},
         {text:"Use jump cuts to keep the best moments.", next:5,
          feedback:"<p>Jump cuts are a standard documentary tool for compressing an interview. Use them on purpose and name them in your self-evaluation.</p>"},
         {text:"Keep the whole answer.", next:5,
          feedback:"<p>Fifty seconds is more than a quarter of a 3:00 cut. Keep only the lines the story needs.</p>"}
       ]},

      {id:5, type:"branch", title:"Changing locations",
       question:lead("Sound Designer", "Editor") + "<p>The documentary moves from a quiet shrine to a busy street. How do you carry the transition?</p>",
       choices:[
         {text:"A J cut: start the street sound before the picture changes.", next:6,
          feedback:"<p>The viewer hears the next place before they see it, which prepares them for the change.</p>"},
         {text:"An L cut: let the shrine sound run over the first street shot.", next:6,
          feedback:"<p>This holds the viewer in the quiet a moment longer. It works when the contrast is the point.</p>"},
         {text:"A hard cut on picture and sound together.", next:6,
          feedback:"<p>A hard cut makes the change sudden. Use it when you want the viewer to feel the jump.</p>"}
       ]},

      {id:6, type:"branch", title:"Audio levels and gaps",
       question:lead("Sound Designer") + "<p>The interview is loud in one clip and quiet in the next, and there is a gap between two takes. What do you do?</p>",
       choices:[
         {text:"Balance the levels in the mixer and fill the gap with room tone from that location.", next:7,
          feedback:"<p>Correct. Nothing spikes or disappears, and matching room tone hides the cut.</p>"},
         {text:"Leave the levels and fill the gap with music.", next:7,
          feedback:"<p>Uneven levels pull the viewer out, and music changes the mood of the scene. Balance the levels and use room tone.</p>"}
       ]},

      {id:7, type:"branch", title:"Color match",
       question:lead("Colorist", "Editor") + "<p>Two clips from the same kitchen do not match: one is warmer and darker. What do you do?</p>",
       choices:[
         {text:"Adjust the contrast and color so the two clips match.", next:8,
          feedback:"<p>Correct. Clips within the same setting should match, or the viewer notices the jump.</p>"},
         {text:"Put the same strong filter on every clip in the film.", next:8,
          feedback:"<p>A filter on everything does not fix a mismatch between two clips. Match the clips first, then decide on a look.</p>"}
       ]},

      {id:8, type:"branch", title:"The 1:30 cut",
       question:lead("Editor", "whole group") + "<p>The 3:00 cut is done. Moving to the 1:30 cut, what does the group remove first?</p>",
       choices:[
         {text:"A whole section the story can stand without.", next:9,
          feedback:"<p>This is the decision the two-cut project teaches. Removing a section keeps the rest of the cut at its natural pace.</p>"},
         {text:"A few frames from every shot.", next:9,
          feedback:"<p>Trimming everything makes every shot feel rushed and saves little time. Remove whole sections first, then trim.</p>"},
         {text:"The recreations, since they are the hardest to fit.", next:9,
          feedback:"<p>The recreations are the spine of the project and are graded on the Shot-Match Sheets. Keep them working in both cuts.</p>"}
       ]},

      {id:9, type:"branch", title:"Does it stand alone?",
       question:lead("Editor", "whole group") + "<p>How do you check that the 1:30 cut stands alone?</p>",
       choices:[
         {text:"Show it to someone who has not seen the 3:00 cut and ask what it is about.", next:10,
          feedback:"<p>Correct. If they can say where it is, what it feels like and why it matters, the short cut works.</p>"},
         {text:"Watch it again ourselves.", next:10,
          feedback:"<p>The group already knows the story, so you fill gaps without noticing. Show it to someone new.</p>"}
       ]},

      {id:10, type:"branch", title:"Music",
       question:lead("Sound Designer", "Editor") + "<p>What music will you use?</p>",
       choices:[
         {text:"A royalty-free track, with its source written down.", next:11,
          feedback:"<p>This is safe to publish. Keep the source and the license for your submission.</p>"},
         {text:"Original music made by someone in the group.", next:11,
          feedback:"<p>This is yours to use. Credit the composer.</p>"},
         {text:"A popular song we like.", next:11,
          feedback:"<p>Commercial music is not cleared for your documentary, and platforms may block it. Choose royalty-free or original music.</p>"}
       ]},

      {id:11, type:"branch", title:"Group size",
       question:"<p>Does your group have a fourth member taking the VFX Artist role?</p>",
       choices:[
         {text:"Yes. We are a group of four.", next:20},
         {text:"No. We are a group of three.", next:22}
       ]},

      {id:20, type:"branch", title:"Titles",
       question:lead("VFX Artist", "Editor") + "<p>How will the titles and lower thirds look?</p>",
       choices:[
         {text:"Simple and readable, held long enough to read twice.", next:21,
          feedback:"<p>A documentary title has one job: to be read. Keep it clear of busy backgrounds.</p>"},
         {text:"Styled after the titles in a film on the list.", next:21,
          feedback:"<p>This can tie the documentary to its influences. Check that the style stays readable over your footage.</p>"}
       ]},

      {id:21, type:"branch", title:"Effects",
       question:lead("VFX Artist", "whole group") + "<p>Would an effect help the documentary?</p>",
       choices:[
         {text:"Only if it explains something, such as a map or a label.", next:30,
          feedback:"<p>Correct. In a documentary, an effect should help the viewer understand what is real.</p>"},
         {text:"A kaiju walking through the street, for fun.", next:30,
          feedback:"<p>Save it for the Deconstruct assignment. In the documentary it would make the viewer doubt the rest of what you show.</p>"}
       ]},

      {id:22, type:"branch", title:"Titles and credits",
       question:lead("Editor", "whole group") + "<p>How will the titles and credits look in the 3:00 cut?</p>",
       choices:[
         {text:"Simple and readable, held long enough to read twice, with credits at the end.", next:30,
          feedback:"<p>A documentary title has one job: to be read. Keep it clear of busy backgrounds.</p>"},
         {text:"Styled after a film on the list, even if it is hard to read.", next:30,
          feedback:"<p>The title still has to be readable over your footage.</p>"}
       ]},

      {id:30, type:"branch", title:"Final check",
       question:lead("Colorist", "Editor") + "<p>Before export, how do you check the cut?</p>",
       choices:[
         {text:"Scrub every cut point for black holes, flash frames and sync.", next:31,
          feedback:"<p>Correct. These errors are easy to miss at full speed and obvious to a viewer.</p>"},
         {text:"Watch it once at normal speed.", next:31,
          feedback:"<p>A single flash frame passes too fast to see at full speed. Check each cut point.</p>"}
       ]},

      {id:31, type:"branch", title:"Shot-Match frames",
       question:lead("Colorist", "whole group") + "<p>Where do you take the recreation frames for the Shot-Match Sheets?</p>",
       choices:[
         {text:"From the final, graded cut.", next:33,
          feedback:"<p>Correct. The sheet should show the frame as it appears in your documentary.</p>"},
         {text:"From the raw footage.", next:33,
          feedback:"<p>Raw footage does not show your grade. Take the frames from the final cut.</p>"}
       ]},

      {id:33, type:"branch", title:"Speech level",
       question:lead("Sound Designer", "Editor") + "<p>Where should the loudest speech land on the audio meter before you export?</p>",
       choices:[
         {text:"Between -12 and -6 dB, with nothing reaching 0.", next:32,
          feedback:"<p>Correct. That range is loud enough to hear clearly and leaves room for a sudden laugh or shout. Keep music and street sound below the speech.</p>"},
         {text:"As close to 0 dB as possible, so it is loud.", next:32,
          feedback:"<p>Anything that goes past 0 is clipped, and a clipped voice cannot be repaired by turning it down. Bring the loudest speech to between -12 and -6 dB.</p>"}
       ]},

      {id:32, type:"branch", title:"Export",
       question:lead("Editor", "Colorist") + "<p>How do you export the two cuts?</p>",
       choices:[
         {text:"MP4 at the highest quality we can, matching the timeline, with the cuts ending at 3:00 and 1:30.", next:49,
          feedback:"<p>Correct. That is what the submission asks for. Set the export resolution and frame rate to the same numbers as your timeline.</p>"},
         {text:"The smallest file possible, so it uploads quickly.", next:49,
          feedback:"<p>A small file loses detail. Export at the highest quality your footage and software will carry.</p>"}
       ]},

      {id:49, type:"text", title:"Next Steps",
       content:"<p>The group delivers the 3:00 cut, the 1:30 cut, the 7 Shot-Match Sheets and a self-evaluation that names the editing techniques you used and why.</p><p>Each member also completes the in-class assignment for their role under Choose Your Role below: Editor, <strong>Genre Emulation</strong>; Sound Designer, <strong>Tone Flip</strong>; Colorist, <strong>Visual + Rhythm Remix</strong>; VFX Artist, <strong>Deconstruct</strong>.</p><p>To plan the structure and pacing of a short location piece, use the <a href=\"https://docs.google.com/forms/d/e/1FAIpQLSdFan9NcmhHkkoo9gCbfEr2dAy_ww_OHZUxpgGeA-4RDTW8VQ/viewform\" target=\"_blank\" rel=\"noopener\">Favorite Place Mini-Location Feature worksheet</a>. To cut a vertical version from the same footage, use the <a href=\"https://docs.google.com/forms/d/e/1FAIpQLSdAkeGIUaRQP5_9E9MVDxE7iNgnLllly8Cnr96ewifkn3vcrA/viewform\" target=\"_blank\" rel=\"noopener\">Tokyo Reel worksheet</a>.</p>",
       next:-1}
    ]
  }, "scenario-post");
})();
