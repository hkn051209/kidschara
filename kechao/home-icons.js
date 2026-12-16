/* A small hand-drawn inventory silhouette for each furniture family. */
(function(g){
'use strict';
const art={
 workbench:'<path fill="#c9905d" d="M7 22h34v6H7zm4 6h5v13h-5zm21 0h5v13h-5z"/><path fill="#81b5a3" d="M15 32h18v5H15z"/><path fill="#6ca995" d="m18 21 3-12 6 2-3 12z"/><path fill="#edcf9e" d="m18 10 2-5 11 3-2 5z"/><path fill="#ffe7ad" d="M30 18h8v4h-8z"/>',
 bench:'<path fill="#e0ad75" d="M8 10h32v14H8z"/><path fill="#b67853" d="M7 27h34v5H7zm4 5h6v9h-6zm20 0h6v9h-6z"/><path fill="#f3c46e" d="M23 13c9-7 11 6 2 8-8 0-11-8-2-8z"/><path fill="#77aa86" d="M14 18c2-4 6-4 7 1-2 3-5 2-7-1zm15 2c3-5 8-4 8-1-2 3-5 4-8 1z"/>',
 stool:'<path fill="#bf7e56" d="M19 25h10v14H19z"/><path fill="#e79479" d="M5 24c1-10 9-16 19-16s17 6 19 16c-6 5-31 5-38 0z"/><circle fill="#fff3c9" cx="16" cy="18" r="3"/><circle fill="#fff3c9" cx="30" cy="16" r="3"/>',
 bath:'<path fill="#83baaa" d="M5 24h38l-5 13H10z"/><path d="M12 37v4m24-4v4"/><circle fill="#bedfe6" cx="13" cy="20" r="6"/><circle fill="#e6f5f1" cx="22" cy="16" r="7"/><circle fill="#b4dded" cx="32" cy="19" r="6"/>',
 tank:'<rect fill="#9cd8d4" x="5" y="11" width="38" height="25" rx="3"/><path fill="#f7d488" d="M8 30h32v6H8z"/><path fill="#e7a367" d="M19 23c4-7 12-5 15 0-4 5-12 7-15 0zm0 0-6-5v10z"/><circle fill="#654633" cx="29" cy="22" r="1"/><path stroke="#e8faf0" fill="none" d="M9 16h30"/>',
 cage:'<rect fill="#dad7b7" x="6" y="12" width="36" height="25" rx="4"/><path fill="#9eb77d" d="M12 35c0-10 6-15 16-18-2 10-9 16-16 18z"/><path fill="none" d="M13 11v-2h22v2M10 29h28m-21 0v7m7-7v7m7-7v7"/>',
 otomobed:'<path fill="#e9a5a9" d="M9 26c-2-8 1-17 5-18 4-1 6 8 5 15m10 0c-1-7 1-15 5-15 4 1 7 9 5 18"/><ellipse fill="#eab1bc" cx="24" cy="31" rx="19" ry="10"/><ellipse fill="#fff1d8" cx="24" cy="30" rx="12" ry="5"/>',
 trampoline:'<path d="M8 31l-2 9m34-9 2 9m-18-8v9"/><ellipse fill="#e2a6b0" cx="24" cy="25" rx="20" ry="9"/><ellipse fill="#5e9990" cx="24" cy="25" rx="15" ry="5"/><path stroke="#e4c474" d="M24 6v4m-7 1 3 2m11-2-3 2"/>',
 slide:'<path fill="none" d="M9 39V11h13v9M8 22h13M8 29h13"/><path fill="#8fbdb0" d="M22 14c0 13 6 19 19 19v6C24 39 15 31 15 14z"/>',
 swing:'<path fill="none" d="M6 41 15 8h18l9 33M10 15h28m-20 0v14m12-14v14"/><rect fill="#e8ac80" x="16" y="28" width="16" height="4" rx="2"/>',
 seesaw:'<path fill="#86b4a3" d="m24 25 7 13H17z"/><path fill="#e6b17b" d="m4 27 38-10 2 6L6 33z"/><path d="m10 25-2-6 8-2m24 1-2-7-7 2"/>',
 blocks:'<path fill="#e9ad87" d="M4 25h14v13H4z"/><path fill="#83b7ad" d="M19 26h12v12H19z"/><path fill="#eed282" d="m24 10 9 13H15z"/><rect fill="#c6abdc" x="33" y="18" width="11" height="20" rx="2"/>',
 caplamp:'<path fill="#e7ae6e" d="M21 25h6v11h-6zm-6 11h18v4H15z"/><path fill="#ffdc90" d="M9 23C8 13 15 8 24 14c9-6 16-1 15 9-6 5-24 5-30 0z"/><path stroke="#fff9cf" d="M24 15v7m-9-6 3 5m15-5-3 5"/>',
 meadowmat:'<ellipse fill="#98c0a1" cx="24" cy="27" rx="20" ry="11"/><path fill="#eab4ae" d="M19 23c0-6 6-7 7-1 7-4 10 3 4 6 4 5-4 7-6 3-5 4-10-2-6-5-5 0-4-4 1-3z"/><circle fill="#f7df9c" cx="24" cy="26" r="2"/>',
 gemclock:'<path fill="#91b9c8" d="m24 5 14 12v19l-14 7L10 36V17z"/><circle fill="#fef2d2" cx="24" cy="24" r="11"/><path fill="none" d="M24 16v8l5 4"/>',
 pocketboss:'<path fill="#bfa0d2" d="M9 30c0-11 5-18 15-18s15 7 15 18l-5 8-7-4-3 4-5-4-6 4z"/><circle fill="#fbf5e4" cx="18" cy="24" r="4"/><circle fill="#fbf5e4" cx="30" cy="24" r="4"/><path d="M18 24h.1m12 0h.1"/>',
 toilet:'<path fill="#d5b482" d="M10 18h28v23H10z"/><path fill="#87a992" d="m5 19 19-13 19 13z"/><path fill="#b98059" d="M18 41V28c0-7 12-7 12 0v13z"/><circle fill="#f7dea6" cx="27" cy="34" r="1"/>',
 starlamp:'<path fill="#ba8c67" d="M21 30h6v7h7v4H14v-4h7z"/><path fill="#f9d578" d="m24 7 4 8 9 1-7 6 2 9-8-4-8 4 2-9-7-6 9-1z"/>',
 cloudpillow:'<path fill="#f8eedf" d="M8 26c-4-8 5-11 10-9 2-8 12-7 14 1 7-2 13 4 9 10 0 5-9 6-16 6-12 1-20 0-17-8z"/><path fill="none" stroke="#c7aac4" d="M15 26q5 2 8 0m6 2 4-2"/>',
 bookshelf:'<rect fill="#b5815d" x="8" y="8" width="32" height="32" rx="2"/><path fill="#efd2a0" d="M12 12h24v23H12z"/><path stroke="#aa734e" d="M12 25h24"/><path stroke-width="4" stroke="#98baa4" d="M16 15v6m14 7v5"/><path stroke-width="4" stroke="#dc9b9d" d="M22 14v7m-4 7v5"/><path stroke-width="4" stroke="#86aac7" d="M29 15v6m-5 7v5"/>',
 pinwheel:'<path stroke="#b58256" d="m24 22-4 19"/><path fill="#e5a7b7" d="m24 23 1-18c11-1 14 5 9 11z"/><path fill="#e9c36f" d="m24 23 18 1c0 12-5 13-11 8z"/><path fill="#87bba4" d="m24 23-1 16c-11 0-14-5-9-11z"/><path fill="#bca8d5" d="m24 23-17-1c0-11 5-13 11-8z"/>',
 logseat:'<path fill="#a77954" d="M9 20h30v15c-6 7-24 7-30 0z"/><ellipse fill="#e6bc86" cx="24" cy="19" rx="15" ry="9"/><ellipse fill="none" cx="24" cy="19" rx="8" ry="4"/><path stroke="#7aa879" d="m13 34 4-4m17 3 2-5"/>',
 gemstand:'<path fill="#b68762" d="M12 33h24l4 8H8z"/><path fill="#a6d4d4" d="m24 7 10 8 1 8-11 7-11-7 1-8z"/><path fill="none" d="m14 15 10 4 10-4m-10 4v11"/>'
};
g.KechaoHomeIcons=(id)=>'<svg viewBox="0 0 48 48" aria-hidden="true"><g stroke="#79533e" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+(art[id]||art.workbench)+'</g></svg>';
})(window);
