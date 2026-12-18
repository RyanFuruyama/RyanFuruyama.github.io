export const caseStudies = {
  "supio": {
    "blocks": [
      {
        "type": "heading",
        "text": "overview"
      },
      {
        "type": "paragraph",
        "text": "Supio is an AI workspace for personal injury law firms. It helps legal teams make sense of case files, build timelines, draft documents, and manage the work that moves a case forward."
      },
      {
        "type": "paragraph",
        "text": "I was a staff product designer and later managed the design team. I worked across the product, from how people found and organized case information to how they worked with AI, and helped build the front end we shipped."
      },
      {
        "type": "heading",
        "text": "whats (not) shown here"
      },
      {
        "type": "paragraph",
        "text": "New legal AI products enter the market all the time. Supio shares very little of its current interface publicly and shows the product mainly through in-person sales and trials. I'm showing very little of the product here for that reason."
      },
      {
        "type": "paragraph",
        "text": "The demo above is a prototype I made while we were rebuilding navigation. I was exploring how panels could keep case details close at hand while still leaving enough room to work."
      },
      {
        "type": "heading",
        "text": "workflow transformation"
      },
      {
        "type": "paragraph",
        "text": "When I joined Supio, I was using AI to build one off design tools, but still primarily in Figma. A few months in, we switched to prototyping on local builds of the repo and putting up our own PRs."
      },
      {
        "type": "paragraph",
        "text": "Since then I design entirely from the command line. This lets me carry a feature from the first design decisions through implementation. At its core not much has changed. I used to make a series of technical drawings to pass instructions to an engineer. Now I pass directions directly to a coding agent with natural language."
      },
      {
        "type": "paragraph",
        "text": "The key is to give the same clarity, direction, and specificity. To do the thinking and make the decisions first, then pass detailed spec to your coding agent. And the payoff to this workflow transition is, my process has become much much faster, and I never have to deal with the shipped work not matching my design file."
      },
      {
        "type": "heading",
        "text": "projects"
      },
      {
        "type": "paragraph",
        "text": "Over the course of a year, I worked on AI context window and token limit management, live transcription, global information architecture, file management, the homepage feed, and automated organization for chat history."
      },
      {
        "type": "paragraph",
        "text": "I also worked on a user-facing event log that provided a comprehensive work history per case, a communications suite that brought fax, email, SMS, and calls together for people and agents, and a new design system."
      },
      {
        "type": "heading",
        "text": "from chat to an agentic workspace"
      },
      {
        "type": "paragraph",
        "text": "In spring 2026, we decided to rebuild Supio as an agentic system. AI chat had lived inside individual cases, even for firms managing thousands at a time. As models could handle larger context windows, we saw a chance to let people ask questions across several cases or across the entire firm."
      },
      {
        "type": "paragraph",
        "text": "Moving chat to the firm level meant rethinking where people started and how they moved between the firm, a case, and the work in front of them. What started as a project to move chat and make a new firm-level homebase quickly escalated into a full product rebuild."
      },
      {
        "type": "paragraph",
        "text": "The design team built much of the new front end directly in the repo. With guidance from Joe, the senior engineer who led front-end development, we replaced Ant Design wholesale with a new system based on shadcn/ui better suited to building with agents."
      },
      {
        "type": "paragraph",
        "text": "The full redesign also gave us designers a chance to kill everything we’d hated about the old experience. We killed every duplicate user flow, solved an awkward chat entry point dilemma, minimized and simplified the homescreen to focus on the agent interaction, and much more. We actually went too far! We cut the secondary and tertiary homepage flows I’d mocked in my prototypes, and I spent a good month redeveloping them so users who came to the product needing help directing their time had hooks for that."
      },
      {
        "type": "paragraph",
        "text": "Even so, the updated design had a massive impact on every important metric we cared about, breaking even our most optimistic projections. The feedback from our users was equally positive. Easily the most impactful product launch I’ve been a part of in my career."
      },
      {
        "type": "image",
        "width": 2958,
        "height": 1736,
        "variants": [{ "src": "/public/work/supio-earlier-workspace-redacted.png", "width": 2958 }],
        "alt": "Earlier Supio case overview with the AI assistant embedded above case information",
        "caption": "[redacted] the earlier workspace, built around a single case. I fixed the two \"Case info\" titles twice and someone kept reverting it! The redesign gave us a chance to level up our design polish"
      },
      {
        "type": "image",
        "image": "supio",
        "width": 3218,
        "height": 1914,
        "alt": "Revised Supio workspace with firm navigation, a central AI composer, and case details on the right",
        "caption": "the revised workspace, with firm-level chat and case details alongside it. We centered the interface and experience around the agent interaction entry point, and created a side panel file system for diving into individual cases, making it easy to drag any particular page or artifact into chat for context"
      },
      {
        "type": "heading",
        "text": "closing"
      },
      {
        "type": "paragraph",
        "text": "I used to design the experience, then work with engineers to figure out what would make it possible. Feasibility reviews often sent us back to revise designs, sometimes making it better, sometimes worse."
      },
      {
        "type": "paragraph",
        "text": "These days, with more PRs than ever in the review queue, designers and PMs must make better use of engineers’ time. We must thoroughly plan the build strategy as part of our initial product thinking."
      },
      {
        "type": "paragraph",
        "text": "I do that work now before a coding agent starts building. I spend as much time designing how a feature will work as I do designing the interface that guides people through it. The new normal for kicking off a project is asking my agent “read this part of the code and explain to me how it currently works.”"
      },
      {
        "type": "paragraph",
        "text": "And it’s been fun. It’s fun to think, it’s fun to build, and it’s fun to learn."
      }
    ]
  },
  "splice": {
    "source": "archive/legacy-site/pages/work_splice_daw_integration/original.html",
    "blocks": [
      {
        "type": "headline",
        "text": "AI assisted music creation"
      },
      {
        "type": "heading",
        "text": "product strategy and design — 2024"
      },
      {
        "type": "paragraph",
        "text": "A breakthrough workflow for capturing musical ideas in context and discovering compatible assets to keep your flow going."
      },
      {
        "type": "paragraph",
        "text": "Drop in any sound; from hummed ideas, to song sections, to MIDI, and retrieve filterable lists of sonically compatible assets. In key, on tempo, and playable beat-matched over your work."
      },
      {
        "type": "embed",
        "src": "https://www.youtube-nocookie.com/embed/-hCX5KLzW3k",
        "title": "Splice Studio One integration product walkthrough"
      },
      {
        "type": "heading",
        "text": "background"
      },
      {
        "type": "paragraph",
        "text": "Splice is a multi-faceted subscription service for musicians, best known for its high quality catalog of royalty-free musical assets."
      },
      {
        "type": "paragraph",
        "text": "DAWs are digital spaces for recording, arranging, and mixing music. Pro-Tools and Garage Band are examples of DAWs."
      },
      {
        "type": "paragraph",
        "text": "In a DAW, musical context can be leveraged to optimize and automate how Splice content gets found, delivered, and used. Many new opportunities branch from there."
      },
      {
        "type": "heading",
        "text": "opportunity"
      },
      {
        "type": "paragraph",
        "text": "Early 2024, the makers of Studio One (a DAW), approached Splice about partnering on their upcoming release."
      },
      {
        "type": "paragraph",
        "text": "We took a request for content and grew it into something much bigger: an opportunity to release a ground-breaking AI assisted workflow for music makers."
      },
      {
        "type": "paragraph",
        "text": "We created a first of its kind product that can intake musical ideas and sort Splice's catalog by compatibility, while offering filtering for additional control. It's the best tool that's been released for getting unstuck and finishing music."
      },
      {
        "type": "heading",
        "text": "my role"
      },
      {
        "type": "paragraph",
        "text": "I led design on all aspects of the product experience. Initial concepts, iterative revisions to find the product opportunity, prototyping, web flows for sign up and account management, UX, UI, etc."
      },
      {
        "type": "paragraph",
        "text": "I collaborated with colleagues on invaluable pre-release research, initial webpage concepts and copy, through many iterations together until we had it right."
      },
      {
        "type": "heading",
        "text": "what problem does it solve?"
      },
      {
        "type": "paragraph",
        "text": "Time to failure. One pitfall in the Splice experience had been a workflow gap between finding musical assets that are interesting, then confirming that they will work in context. The prior workflow included surface switching, context switching, and repeated editing and review to determine whether an asset could be modified to work. We wanted to shorten the time and effort to failure to something close to 0."
      },
      {
        "type": "subheading",
        "text": "dilemma of choice"
      },
      {
        "type": "paragraph",
        "text": "Splice has the best catalog of its kind in the market. The quality of the concepts, the execution, the sounds themselves, has been widely credited with improving the music we hear on the radio. However, as they approach the 2 million mark for assets, adding to this massive catalog will naturally have diminishing returns. The more content a cloud service offers, the more they add to the difficult problem of how a user navigates those vast choices. We sought to avoid this issue altogether with a new discovery workflow that will improve as the catalog grows."
      },
      {
        "type": "heading",
        "text": "who is it for?"
      },
      {
        "type": "paragraph",
        "text": "We initially had newer musicians in mind, and our first concepts were about helping people get started. We called that the \"blank slate\" problem. However, we failed to validate this as priority problem with our audience. Rather the opposite. Many music makers, beginner to advanced, have abundant ideas. The problem musicians care about most is finishing."
      },
      {
        "type": "paragraph",
        "text": "So, we made a major pivot to a product experience that assumes a user can bring their own ideas. We focused on helping them expand, extend, and complete those ideas."
      },
      {
        "type": "paragraph",
        "text": "We also gave careful consideration to our context as a subscription add-on to a newly purchased product, as well as the overall busy nature of DAWs. To address this, we focused on clean inviting UI and built the first ever Splice free trial that includes 100% unlocked use of the product. People can try the integration with no risk. We then added always-free assets for our most subscription wary customers. In their case, the initial product goal is for them to discover the superior quality of Splice sounds."
      },
      {
        "type": "image",
        "variants": [
          {
            "src": "/public/work/case-studies/splice-24-640.webp",
            "width": 640
          },
          {
            "src": "/public/work/case-studies/splice-24-1168.webp",
            "width": 1168
          }
        ],
        "width": 1168,
        "height": 642,
        "alt": "Splice product interface",
        "caption": "Samples preview in key, at the right BPM, and on beat over your music. You can hear what works without stopping playback"
      },
      {
        "type": "image",
        "variants": [
          {
            "src": "/public/work/case-studies/splice-27-640.webp",
            "width": 640
          },
          {
            "src": "/public/work/case-studies/splice-27-1168.webp",
            "width": 1168
          }
        ],
        "width": 1168,
        "height": 642,
        "alt": "Splice product interface",
        "caption": "Search with Sound starts by dropping audio from the session into the Splice panel"
      },
      {
        "type": "heading",
        "text": "search with sound"
      },
      {
        "type": "paragraph",
        "text": "This is the flagship feature. Splice has developed musical compatibility AI, a service that can pair sound by how well they fit together. The tech was initially releasing in Create, a loop builder that uses a stack of samples as reference to find the next best layer. We asked if it might be possible to use that tech, CoSo, to sort long, filterable, lists of samples rather than finding one at a time. The machine learning team supported us with an API update before we launched. The end result is an AI assisted music making workflow that's highly user driven. Give it context and a job, and it delivers materials to inspire and fuel the next steps. It's a machine for getting unstuck; it drastically improves the speed of sample discovery, accuracy, and implementation."
      },
      {
        "type": "heading",
        "text": "the humble onboarding"
      },
      {
        "type": "paragraph",
        "text": "Our simple onboarding was the space where we iterated the most on design. One of our foundational design goals was to be minimalist and efficient, so we mostly avoided talking to the user elsewhere in the product. The onboarding is the crucial space to explain what this tool is for, what Splice is, and entice people to try it. More than anything, through many rounds of testing and feedback, we revised our language. For example, it took 6 months to land on Search with Sound as the phrase that made sense to testers! We learned that the more we tried to explain our features, the more confused people were. When we kept the copy simple most testers intuited how the tool worked correctly."
      },
      {
        "type": "gallery",
        "label": "Splice onboarding screens",
        "images": [
          {
            "type": "image",
            "variants": [
              {
                "src": "/public/work/case-studies/splice-30-640.webp",
                "width": 640
              },
              {
                "src": "/public/work/case-studies/splice-30-740.webp",
                "width": 740
              }
            ],
            "width": 740,
            "height": 1740,
            "alt": "Splice product interface",
            "caption": "welcome screen"
          },
          {
            "type": "image",
            "variants": [
              {
                "src": "/public/work/case-studies/splice-31-640.webp",
                "width": 640
              },
              {
                "src": "/public/work/case-studies/splice-31-740.webp",
                "width": 740
              }
            ],
            "width": 740,
            "height": 1740,
            "alt": "Splice product interface",
            "caption": "previewing sounds in context"
          },
          {
            "type": "image",
            "variants": [
              {
                "src": "/public/work/case-studies/splice-32-640.webp",
                "width": 640
              },
              {
                "src": "/public/work/case-studies/splice-32-740.webp",
                "width": 740
              }
            ],
            "width": 740,
            "height": 1740,
            "alt": "Splice product interface",
            "caption": "introducing Search with Sound"
          },
          {
            "type": "image",
            "variants": [
              {
                "src": "/public/work/case-studies/splice-33-640.webp",
                "width": 640
              },
              {
                "src": "/public/work/case-studies/splice-33-740.webp",
                "width": 740
              }
            ],
            "width": 740,
            "height": 1740,
            "alt": "Splice product interface",
            "caption": "sounds included with Studio One"
          }
        ]
      },
      {
        "type": "gallery",
        "label": "additional Splice AI assistant screens",
        "title": "additional screens",
        "images": [
          {
            "type": "image",
            "caption": "logged out homepage",
            "variants": [
              {
                "src": "/public/work/case-studies/splice-37-640.webp",
                "width": 640
              },
              {
                "src": "/public/work/case-studies/splice-37-740.webp",
                "width": 740
              }
            ],
            "width": 740,
            "height": 1740,
            "alt": "logged out homepage"
          },
          {
            "type": "image",
            "caption": "search panel",
            "variants": [
              {
                "src": "/public/work/case-studies/splice-38-640.webp",
                "width": 640
              },
              {
                "src": "/public/work/case-studies/splice-38-740.webp",
                "width": 740
              }
            ],
            "width": 740,
            "height": 1740,
            "alt": "search panel"
          },
          {
            "type": "image",
            "caption": "regular search results",
            "variants": [
              {
                "src": "/public/work/case-studies/splice-39-640.webp",
                "width": 640
              },
              {
                "src": "/public/work/case-studies/splice-39-740.webp",
                "width": 740
              }
            ],
            "width": 740,
            "height": 1740,
            "alt": "regular search results"
          },
          {
            "type": "image",
            "caption": "search with sound hover",
            "variants": [
              {
                "src": "/public/work/case-studies/splice-40-640.webp",
                "width": 640
              },
              {
                "src": "/public/work/case-studies/splice-40-740.webp",
                "width": 740
              }
            ],
            "width": 740,
            "height": 1740,
            "alt": "search with sound hover"
          },
          {
            "type": "image",
            "caption": "search with sound results",
            "variants": [
              {
                "src": "/public/work/case-studies/splice-41-640.webp",
                "width": 640
              },
              {
                "src": "/public/work/case-studies/splice-41-740.webp",
                "width": 740
              }
            ],
            "width": 740,
            "height": 1740,
            "alt": "search with sound results"
          }
        ]
      }
    ]
  },
  "output": {
    "source": "archive/legacy-site/pages/work_output/original.html",
    "blocks": [
      {
        "type": "headline",
        "text": "designing a playable subscription from launch to 2.0"
      },
      {
        "type": "heading",
        "text": "ux and research — 2018"
      },
      {
        "type": "paragraph",
        "text": "Output is a music company known for well designed, innovative products. Many songs you hear on the radio use at least one of their instruments. They also sell furniture. I handled UX for our instruments and website, and helped launch a first of its kind content subscription service/instrument called Arcade. Towards the end of my time I redesigned their web platform."
      },
      {
        "type": "heading",
        "text": "Arcade launch"
      },
      {
        "type": "heading",
        "text": "background"
      },
      {
        "type": "paragraph",
        "text": "I was initially hired at Output to help with wire-frames for their first large scale software product. They were looking for assistance designing features, layouts, and flows. Quickly I found the opportunity to contribute to the overall function of design on the team, introducing research and usability tests to our iterative process, and refining how we documented designs for developer handoff."
      },
      {
        "type": "heading",
        "text": "opportunity"
      },
      {
        "type": "paragraph",
        "text": "Arcade was my first project at Output. It was an early cloud-connected instrument that let musicians discover, play, and reshape an ever-growing library of sounds directly inside the plug-in. Subscribers got new loops every day."
      },
      {
        "type": "heading",
        "text": "my role"
      },
      {
        "type": "paragraph",
        "text": "My title was ux designer, and at Output this meant everything design related until the final visuals. I did research, user flows, layouts and IA. From time to time I did end to end work including visual designs, like on the marketplace browser for Arcade, and in some UI nuances like pitch shifting and our knob designs."
      },
      {
        "type": "image",
        "variants": [
          {
            "src": "/public/work/case-studies/output-11-640.webp",
            "width": 640
          },
          {
            "src": "/public/work/case-studies/output-11-995.webp",
            "width": 995
          }
        ],
        "width": 995,
        "height": 620,
        "alt": "Output Arcade product interface",
        "video": "/public/work/case-studies/output-11-995.mp4",
        "caption": "A walkthrough of Arcade’s instrument screens and controls"
      },
      {
        "type": "image",
        "variants": [
          {
            "src": "/public/work/case-studies/output-16-640.webp",
            "width": 640
          },
          {
            "src": "/public/work/case-studies/output-16-995.webp",
            "width": 995
          }
        ],
        "width": 995,
        "height": 620,
        "alt": "Output Arcade product interface",
        "video": "/public/work/case-studies/output-16-995.mp4",
        "caption": "Finding and loading new sounds in Arcade"
      },
      {
        "type": "gallery",
        "label": "additional screens from the Arcade launch",
        "title": "additional screens from the Arcade launch",
        "images": [
          {
            "type": "image",
            "caption": "loop editing window",
            "variants": [
              {
                "src": "/public/work/case-studies/output-19-640.webp",
                "width": 640
              },
              {
                "src": "/public/work/case-studies/output-19-750.webp",
                "width": 750
              }
            ],
            "width": 750,
            "height": 468,
            "alt": "loop editing window"
          },
          {
            "type": "image",
            "caption": "modifier editing window",
            "variants": [
              {
                "src": "/public/work/case-studies/output-20-640.webp",
                "width": 640
              },
              {
                "src": "/public/work/case-studies/output-20-750.webp",
                "width": 750
              }
            ],
            "width": 750,
            "height": 468,
            "alt": "modifier editing window"
          },
          {
            "type": "image",
            "caption": "mixer and effects",
            "trimTop": true,
            "variants": [
              {
                "src": "/public/work/case-studies/output-21-640.webp",
                "width": 640
              },
              {
                "src": "/public/work/case-studies/output-21-750.webp",
                "width": 750
              }
            ],
            "width": 750,
            "height": 469,
            "alt": "mixer and effects"
          },
          {
            "type": "image",
            "caption": "modulation editor",
            "variants": [
              {
                "src": "/public/work/case-studies/output-22-640.webp",
                "width": 640
              },
              {
                "src": "/public/work/case-studies/output-22-750.webp",
                "width": 750
              }
            ],
            "width": 750,
            "height": 468,
            "alt": "modulation editor"
          },
          {
            "type": "image",
            "caption": "browser feed",
            "variants": [
              {
                "src": "/public/work/case-studies/output-23-640.webp",
                "width": 640
              },
              {
                "src": "/public/work/case-studies/output-23-750.webp",
                "width": 750
              }
            ],
            "width": 750,
            "height": 468,
            "alt": "browser feed"
          },
          {
            "type": "image",
            "caption": "browser: product lines",
            "trimTop": true,
            "variants": [
              {
                "src": "/public/work/case-studies/output-24-640.webp",
                "width": 640
              },
              {
                "src": "/public/work/case-studies/output-24-750.webp",
                "width": 750
              }
            ],
            "width": 750,
            "height": 469,
            "alt": "browser: product lines"
          },
          {
            "type": "image",
            "caption": "single product lines page",
            "trimTop": true,
            "variants": [
              {
                "src": "/public/work/case-studies/output-25-640.webp",
                "width": 640
              },
              {
                "src": "/public/work/case-studies/output-25-750.webp",
                "width": 750
              }
            ],
            "width": 750,
            "height": 468,
            "alt": "single product lines page"
          }
        ]
      },
      {
        "type": "heading",
        "text": "2.0 redesign"
      },
      {
        "type": "paragraph",
        "text": "After we launched Arcade, we focused on improving browsing and getting more trialists to stick around. We used Amplitude to see what people did, and interviews, usability tests, and surveys to understand why."
      },
      {
        "type": "paragraph",
        "text": "One insight stood out. Arcade was often used to make a decent track a great one. One user described it as “sprinkles” at the end of production. Well, many musicians finish one, or fewer, songs a month. Churning trialists weren’t reaching for Arcade often enough to justify a monthly payment."
      },
      {
        "type": "paragraph",
        "text": "Our solution was to add a new use case by offering chromatic instruments alongside the loop player. In 2.0, you could get your initial ideas down with a chromatic instrument, then embellish later with the loop \"sprinkles\"."
      },
      {
        "type": "paragraph",
        "text": "We had to fully rebuild the product to accommodate the new sound engine and larger instrument files. I designed a progressive loading system that would bring the same level of quick and seamless interaction with cloud based content that our loops based content offered."
      },
      {
        "type": "paragraph",
        "text": "At the same time we’d figured out how to bring a React layer into our C++ environment, unlocking more modern front-end capabilities. So we embarked on a top to bottom redesign, and got to fix many subtle UX and UI issues we’d uncovered post launch. Among them: consolidating a universal search, reorganizing our IA to better match new user expectations, and integrating tutorial content."
      },
      {
        "type": "gallery",
        "label": "Arcade 2.0 screens",
        "images": [
          {
            "type": "image",
            "caption": "Navigation was shifted to the left edge, and the keyboard was redone with a more minimalist approach",
            "variants": [
              {
                "src": "/public/work/case-studies/output-arcade-2-playable-640.webp",
                "width": 640
              },
              {
                "src": "/public/work/case-studies/output-arcade-2-playable-1200.webp",
                "width": 1200
              },
              {
                "src": "/public/work/case-studies/output-arcade-2-playable-1454.webp",
                "width": 1454
              }
            ],
            "width": 1454,
            "height": 887,
            "alt": "Arcade 2.0 playable surface with the Overture instrument and four macro controls"
          },
          {
            "type": "image",
            "caption": "We added smooth animated transitions between the instrument and the browser, and left a notch cut out so your loaded instrument always has a sense of being the foundational page",
            "variants": [
              {
                "src": "/public/work/case-studies/output-arcade-2-home-640.webp",
                "width": 640
              },
              {
                "src": "/public/work/case-studies/output-arcade-2-home-1200.webp",
                "width": 1200
              },
              {
                "src": "/public/work/case-studies/output-arcade-2-home-1456.webp",
                "width": 1456
              }
            ],
            "width": 1456,
            "height": 891,
            "alt": "Arcade 2.0 home showing the Future Perfect release and recommended kits"
          },
          {
            "type": "image",
            "caption": "Universal search, reorganized IA, and revised microcopy",
            "variants": [
              {
                "src": "/public/work/case-studies/output-arcade-2-search-640.webp",
                "width": 640
              },
              {
                "src": "/public/work/case-studies/output-arcade-2-search-1200.webp",
                "width": 1200
              },
              {
                "src": "/public/work/case-studies/output-arcade-2-search-1456.webp",
                "width": 1456
              }
            ],
            "width": 1456,
            "height": 885,
            "alt": "Arcade 2.0 search with filters, sampler kits, and a kit download preview"
          }
        ]
      }
    ]
  },
  "tomatoshark": {
    "source": "archive/legacy-site/pages/work_tomatoshark/original.html",
    "blocks": [
      {
        "type": "headline",
        "text": "solo designing a 0 → 1 marketplace"
      },
      {
        "type": "heading",
        "text": "design + more — 2014"
      },
      {
        "type": "paragraph",
        "text": "While working at TomatoShark, I designed an Etsy-like marketplace for music licensing. Music licensing is a process of granting rights to the use of copyrighted music for film, games, etc."
      },
      {
        "type": "heading",
        "text": "background"
      },
      {
        "type": "paragraph",
        "text": "TomatoShark was a disruptor in the music licensing industry. We built the first open, online marketplace where a musician could license directly to the end-user."
      },
      {
        "type": "heading",
        "text": "opportunity"
      },
      {
        "type": "paragraph",
        "text": "There's no easy way to get into music licensing for creators. If you're lucky enough to get a placement, it's not uncommon to get a predatory deal. On the other side, someone makes an independent game or film and needs music. Where do they start? We saw an opportunity to provide safety, convenience, and guidance to both buyers and sellers in this industry."
      },
      {
        "type": "paragraph",
        "text": "This was my introduction to design. There was no designer on our tiny team, so I fell into that role in addition to my PM responsibilities. Over 2 years I took over leadership of the company, made many mistakes, and fell in love with product development."
      },
      {
        "type": "paragraph",
        "text": "I conducted constant research to uncover pain points in the industry, and developed solutions to the problems I found. Behind the marketplace was a flexible contract system and a pricing tool that helped sellers figure out what to charge, from a wedding video to a placement in a blockbuster film."
      },
      {
        "type": "paragraph",
        "text": "We knew we'd found product-market fit when Grammy-winning musicians and sellers with established licensing businesses started signing up. They'd been looking for a tool like ours. We tracked seller and catalog growth against targets on our roadmap, and by the end we were blowing past both."
      },
      {
        "type": "heading",
        "text": "my role"
      },
      {
        "type": "paragraph",
        "text": "I handled design from initial ideation and validation to feature flows and layouts, then handed my work off to a visual designer to elevate the look and feel."
      },
      {
        "type": "paragraph",
        "text": "This included research, CX, UX, account management, marketing, and everything that goes into launching a marketplace startup."
      },
      {
        "type": "image",
        "variants": [
          {
            "src": "/public/work/case-studies/tomatoshark-13-640.webp",
            "width": 640
          },
          {
            "src": "/public/work/case-studies/tomatoshark-13-1400.webp",
            "width": 1400
          }
        ],
        "width": 1469,
        "height": 878,
        "alt": "TomatoShark product interface",
        "video": "/public/work/case-studies/tomatoshark-13-1400.mp4"
      },
      {
        "type": "heading",
        "text": "basic site overview"
      },
      {
        "type": "paragraph",
        "text": "Shoppers were encouraged to begin their search as their first action on the site."
      },
      {
        "type": "paragraph",
        "text": "All songs could be easily previewed and licensed, with no need to create an account."
      },
      {
        "type": "heading",
        "text": "streamlined checkout"
      },
      {
        "type": "paragraph",
        "text": "We kept checkout within the license selection UI to keep it as streamlined as possible. No extra pages."
      },
      {
        "type": "paragraph",
        "text": "Research and testing led to a simple two tiered hierarchy for license options."
      },
      {
        "type": "paragraph",
        "text": "Shoppers ranged in experience, from first-time music licensers to professionals, so checkout process was made to be simple, educational, but also demonstrate our deep knowledge of music licensing to the user to establish trust."
      },
      {
        "type": "image",
        "variants": [
          {
            "src": "/public/work/case-studies/tomatoshark-21-640.webp",
            "width": 640
          },
          {
            "src": "/public/work/case-studies/tomatoshark-21-1400.webp",
            "width": 1400
          }
        ],
        "width": 1469,
        "height": 878,
        "alt": "TomatoShark product interface",
        "video": "/public/work/case-studies/tomatoshark-21-1400.mp4"
      },
      {
        "type": "gallery",
        "label": "TomatoShark screens",
        "title": "screens",
        "images": [
          {
            "type": "image",
            "variants": [
              {
                "src": "/public/work/case-studies/tomatoshark-23-500.webp",
                "width": 500
              }
            ],
            "width": 500,
            "height": 1533,
            "alt": "TomatoShark product interface"
          },
          {
            "type": "image",
            "variants": [
              {
                "src": "/public/work/case-studies/tomatoshark-24-640.webp",
                "width": 640
              },
              {
                "src": "/public/work/case-studies/tomatoshark-24-1000.webp",
                "width": 1000
              }
            ],
            "width": 1000,
            "height": 1563,
            "alt": "TomatoShark product interface"
          },
          {
            "type": "image",
            "variants": [
              {
                "src": "/public/work/case-studies/tomatoshark-25-640.webp",
                "width": 640
              },
              {
                "src": "/public/work/case-studies/tomatoshark-25-1400.webp",
                "width": 1400
              }
            ],
            "width": 1680,
            "height": 1225,
            "alt": "TomatoShark product interface"
          }
        ]
      }
    ]
  },
  "astra": {
    "source": "archive/project-assets/astra-retro/manifest.json",
    "blocks": [
      {
        "type": "headline",
        "text": "a more inviting way to shape sound"
      },
      {
        "type": "heading",
        "text": "product design — 2021 · unreleased"
      },
      {
        "type": "paragraph",
        "text": "Astra Play was a learning synth built for newer music makers. I translated a dense, expert oriented sound design system into an instrument built around simple shapes, visual feedback, and learning through play."
      },
      {
        "type": "paragraph",
        "text": "The goal was to provide the depth of a professional synth without asking someone to learn sound design before they could make music."
      },
      {
        "type": "heading",
        "text": "background"
      },
      {
        "type": "paragraph",
        "text": "Towards the end of 2020, Splice was exploring how they might serve newer musicians better, to widen their addressable market. New musicians that began a Splice Sounds subscription (access to loops) rarely retained."
      },
      {
        "type": "paragraph",
        "text": "New musicians typically don’t have good “gear” yet, like drum machines and great synths, so they are less likely to have a good foundation to lay in loops. Hard to get great value out of your new loops subscription when that’s your situation. Splice planned to address this opportunity by adding essential instruments to the primary Splice subscription, and offering additional sounds for that gear in the marketplace. Around the same time we launched Skills, a music production education platform."
      },
      {
        "type": "paragraph",
        "text": "The dream was to one day integrate all of our services, so learning, making music, and purchasing Splice content could be presented as one synergistic, sticky membership experience. The MVP: give you things that sound good, and teach you how to use them."
      },
      {
        "type": "heading",
        "text": "my role"
      },
      {
        "type": "paragraph",
        "text": "I was the sole designer on Astra Play. My task was to take the technology from a finished synth Splice had purchased and turn it into a product better suited to newer musicians and the Splice ecosystem."
      },
      {
        "type": "paragraph",
        "text": "I broke down the underlying functionality, rethought the interface, explored a visual language for each sound source, and prototyped how those shapes would respond to parameter changes. I also designed the experience for previewing and purchasing new presets from the cloud marketplace."
      },
      {
        "type": "heading",
        "text": "the starting point"
      },
      {
        "type": "paragraph",
        "text": "The acquired synth offered a deep set of sound sources, modulation options, and effects. Its interface exposed that complexity directly. Astra Play needed a different starting point: helping someone find a sound they liked and confidently make it their own."
      },
      {
        "type": "image",
        "width": 1920,
        "height": 1200,
        "variants": [
          {
            "src": "/public/work/case-studies/astra-original-interface-640.webp",
            "width": 640
          },
          {
            "src": "/public/work/case-studies/astra-original-interface-1400.webp",
            "width": 1400
          }
        ],
        "caption": "original Astra interface; Splice styling by Alex Fitch",
        "alt": "The original Astra interface, with dense oscillator controls, modulation lanes, effects, and a keyboard",
        "background": null
      },
      {
        "type": "heading",
        "text": "designing for play"
      },
      {
        "type": "paragraph",
        "text": "I organized the instrument around a few essential ideas: how volume changes over time, setting and modulating the character of the source sound, and filtering. Large, distinct controls made these relationships visible. A dot-grid visualizer added feedback while playing and shaping sounds, and a dedicated information area could explain parameters as people explored."
      },
      {
        "type": "paragraph",
        "text": "The instrument was designed to be preset-driven. Splice sound designers would work in a more complex interface to create the source sounds, effects, and modulations. Musicians would then manipulate that work with much simpler, summed controls."
      },
      {
        "type": "paragraph",
        "text": "I wanted to move away from the visual conventions of traditional synths. Simple shapes, parameter-driven animation, and a black-paper texture gave the interface an organic feel while keeping the focus on the sound."
      },
      {
        "type": "image",
        "width": 2048,
        "height": 790,
        "variants": [
          {
            "src": "/public/work/case-studies/astra-early-iteration-640.webp",
            "width": 640
          },
          {
            "src": "/public/work/case-studies/astra-early-iteration-1400.webp",
            "width": 1400
          }
        ],
        "caption": "an early Play prototype showing the animated controls. I wanted it to feel like a magical business card with shifting ink",
        "alt": "Astra Play prototype demonstrating animated envelope, sound-source, and filter controls",
        "background": null,
        "video": "/public/work/case-studies/astra-play-animations-1600.mp4",
        "videoMobile": "/public/work/case-studies/astra-play-animations-960.mp4"
      },
      {
        "type": "heading",
        "text": "visualizing sound"
      },
      {
        "type": "paragraph",
        "text": "I explored graphic representations of analog subtractive, grain, sample, FM, and wavetable sound sources. For analog sounds, changing the number of sides and the smoothness of corners could move the shape from a circle to a square or a many-sided form. FM used pointed shapes that could shift between tight spikes and broader, smoother points. Both shape changes corresponded to the relative harshness and smoothness of the sound source."
      },
      {
        "type": "paragraph",
        "text": "I represented the grain engine with raindrops that changed orientation, direction, and density to match the core parameters, and for the wave table synth, a style of synthesis that morphs one wave form to another, I designed a basic representation of the core concept that animated from one shape to another."
      },
      {
        "type": "image",
        "width": 1240,
        "height": 701,
        "variants": [
          {
            "src": "/public/work/case-studies/astra-sound-sources-original-640.webp",
            "width": 640
          },
          {
            "src": "/public/work/case-studies/astra-sound-sources-original-1240.webp",
            "width": 1240
          }
        ],
        "caption": "analog, grain, wavetable, and FM sound-source designs",
        "alt": "Yellow analog shapes, pink grain shapes, green wavetable shapes, and blue FM shapes showing different parameter states",
        "background": "#202320"
      },
      {
        "type": "heading",
        "text": "finding the sample shape"
      },
      {
        "type": "paragraph",
        "text": "The sample source was the hardest to resolve. I explored ways to show playback direction and trimming through changes to a single shape, balancing a clear connection to the sound with a graphic that would work alongside the other sources."
      },
      {
        "type": "image",
        "width": 1520,
        "height": 2119,
        "cropLeft": 486,
        "variants": [
          {
            "src": "/public/work/case-studies/astra-sample-explorations-original-640.webp",
            "width": 640
          },
          {
            "src": "/public/work/case-studies/astra-sample-explorations-original-1400.webp",
            "width": 1400
          },
          {
            "src": "/public/work/case-studies/astra-sample-explorations-original-1520.webp",
            "width": 1520
          }
        ],
        "caption": "exploring how sample direction and trimming could be represented visually",
        "alt": "A sheet of pink sample-source shape explorations, including forward, reversed, and trimmed variations",
        "background": "#202320"
      },
      {
        "type": "heading",
        "text": "testing combinations"
      },
      {
        "type": "paragraph",
        "text": "I built matrices of source pairings to see which designs stayed readable when overlaid with other sources or with themselves. I then prototyped the most promising combinations to find conflicts that only appeared as the shapes animated and changed form."
      },
      {
        "type": "image",
        "width": 6728,
        "height": 4238,
        "mobileImage": {
          "width": 1600,
          "height": 2527,
          "variants": [
            { "src": "/public/work/case-studies/astra-source-pairings-mobile-800.webp?v=2", "width": 800 },
            { "src": "/public/work/case-studies/astra-source-pairings-mobile-1600.webp?v=2", "width": 1600 }
          ]
        },
        "variants": [
          {
            "src": "/public/work/case-studies/astra-source-pairings-original-640.webp",
            "width": 640
          },
          {
            "src": "/public/work/case-studies/astra-source-pairings-original-1400.webp",
            "width": 1400
          },
          {
            "src": "/public/work/case-studies/astra-source-pairings-original-2400.webp",
            "width": 2400
          }
        ],
        "caption": "testing sound-source combinations and overlap",
        "alt": "A matrix of paired sound-source graphics showing how different colors and shapes overlap inside instrument cards",
        "background": "#202320"
      },
      {
        "type": "image",
        "width": 3642,
        "height": 1454,
        "variants": [
          {
            "src": "/public/work/unreleased-synth-640.webp",
            "width": 640
          },
          {
            "src": "/public/work/unreleased-synth-1200.webp",
            "width": 1200
          },
          {
            "src": "/public/work/unreleased-synth-1800.webp",
            "width": 1800
          }
        ],
        "alt": "Final Astra Play interface with envelope controls, layered sound-source graphics, a central dot-grid visualizer, and effects"
      },
      {
        "type": "heading",
        "text": "the final design"
      },
      {
        "type": "paragraph",
        "text": "The final Astra Play design, before the engineering-constrained revision. The first set of parameters allow classic volume presets with fine tuning to the onset of a sound and the tail. It was my belief, and still is, that the first thing someone new to synths should explore is programmed volume modulation. For the uninitiated, it’s always a surprise just how much this influences the vibe of the finished sound, and is a joy to explore."
      },
      {
        "type": "paragraph",
        "text": "Next is the large dot matrix visualizer driven by EQ and waveforms, a piece of the synth that provides live feedback as a user plays the instrument and adjusts the controls. Under this we have simpler circles for the designed macros, single controls tied to many parameters, set up by the sound designers who made the preset. This simple, compact UI element shrinks or expands on a click and drag."
      },
      {
        "type": "paragraph",
        "text": "The next two cards have to do with the tonality/character of the sound. They offer minimalist controls for each synth engine, and an edit state which flips the card and allows the users to change the underlying engines and modes selected by the preset designer."
      },
      {
        "type": "paragraph",
        "text": "Under these I set aside a large area for hover text tooltips, so novice users can get explanations and education as they interact with the interface. Lastly, on the far right edge, I placed simple on / off switches for some of the more complex pieces of the underlying preset design."
      },
      {
        "type": "heading",
        "text": "adapting to constraints"
      },
      {
        "type": "paragraph",
        "text": "The original Play design was built on an agreement that we would add additional summing capabilities to the underlying sound design interface controls, so I could present single sliders which in truth were connected to many. Plans changed, the release was moved up, and adding anything new to the sound engine became unfeasible."
      },
      {
        "type": "paragraph",
        "text": "So I developed a second approach that kept the existing engine and effect behavior, simplified the primary interface, and put more emphasis on presets and the marketplace."
      },
      {
        "type": "paragraph",
        "text": "Apart from adding the visualizer we had already begun developing, this version avoided changes to the underlying synth functionality. I focused solely on presenting a less intimidating interface that invited newer music makers to explore."
      },
      {
        "type": "image",
        "width": 1696,
        "height": 790,
        "variants": [
          {
            "src": "/public/work/case-studies/astra-second-iteration-640.webp",
            "width": 640
          },
          {
            "src": "/public/work/case-studies/astra-second-iteration-1400.webp",
            "width": 1400
          }
        ],
        "caption": "a second approach built around the existing engine and effect behavior",
        "alt": "The second Astra Play interface with sound-source controls, a central dot-grid visualizer, and a preset browser",
        "background": null
      },
      {
        "type": "heading",
        "text": "life finds a way"
      },
      {
        "type": "paragraph",
        "text": "Astra Play was never released. Priorities changed, and Splice shipped the more complex sound-design interface to the market instead."
      },
      {
        "type": "paragraph",
        "text": "The project brought together two ideas I kept returning to at Splice: reducing the complexity of powerful creative tools, and connecting discovery with making music. Later we used the pieces of what we’d built for Play to build Splice Connect, a direct-to-plugin shopping experience for our preset marketplace, and Vessel, a sample based instrument with much the same ethos as Play."
      }
    ]
  }
};
