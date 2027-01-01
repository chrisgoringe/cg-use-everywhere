import { app } from "../../scripts/app.js";
import { convert_to_links } from "./use_everywhere_apply.js";
import { Logger, is_UEnode, node_can_broadcast, is_able_to_broadcast, running_nodes2 } from "./use_everywhere_utilities.js";
import { settingsCache } from "./use_everywhere_cache.js";
import { visible_graph } from "./use_everywhere_subgraph_utils.js";
import { edit_restrictions } from "./ue_properties_editor.js";
import { color_opt_list, group_opt_list, i18ify_settings, repeated_type_opt_list } from "./i18n.js";
import { VERSION, shared } from "./shared.js";
import { for_all_graphs } from "./recursive_callbacks.js";
import { SHOW_LINKS } from "./constants.js";


const _SETTINGS = [
    {
        id: "Use Everywhere.About",
        name: `Version ${VERSION}`,
        type: () => {return document.createElement('span')},
    },  
    {
        id: "Use Everywhere.Defaults.applytounrepeated",
        name: "Default setting for 'Apply to Unrepeated'",
        type: "boolean",
        defaultValue: false,
        onChange: settingsCache.onSettingChange,
    },  
    {
        id: "Use Everywhere.Defaults.sendtoany",
        name: "Default setting for 'Send to Any'",
        type: "boolean",
        defaultValue: false,
        onChange: settingsCache.onSettingChange,
    },  
    {
        id: "Use Everywhere.Defaults.sendstringtocombos",
        name: "Default setting for 'Send String to Combos'",
        type: "boolean",
        defaultValue: false,
        onChange: settingsCache.onSettingChange,
    }, 
    {
        id: "Use Everywhere.Defaults.repeatedtypes",
        name: "Default setting for 'repeated types'",
        type: "combo",
        options: repeated_type_opt_list(),
        defaultValue: 0,
        onChange: settingsCache.onSettingChange,
    },
    {
        id: "Use Everywhere.Defaults.group",
        name: "Default setting for 'Group'",
        type: "combo",
        options: group_opt_list(),
        defaultValue: 0,
        onChange: settingsCache.onSettingChange,
    },
    {
        id: "Use Everywhere.Defaults.color",
        name: "Default setting for 'Color'",
        type: "combo",
        options: color_opt_list(),
        defaultValue: 0,
        onChange: settingsCache.onSettingChange,
    },
    {
        id: "Use Everywhere.Graphics.showlinks",
        name: "Show links",
        type: "combo",
        options: [ 
            {value:SHOW_LINKS.OFF,                     text:"All off"}, 
            {value:SHOW_LINKS.SELECTED,                text:"Selected nodes"}, 
            {value:SHOW_LINKS.MOUSE_OVER,              text:"Mouseover node"}, 
            {value:SHOW_LINKS.SELECTED_AND_MOUSE_OVER, text:"Selected and mouseover nodes"}, 
            {value:SHOW_LINKS.ON,                      text:"All on"}],
        defaultValue: 3,
        onChange: settingsCache.onSettingChange,
    },      
    {
        id: "Use Everywhere.Graphics.fuzzlinks",
        name: "Statically distinguish UE links",
        type: "boolean",
        tooltip: "Render UE links, when shown, differently from normal links. Much lower performance cost than animation.",
        defaultValue: true,
        onChange: settingsCache.onSettingChange,
    },  
    {
        id: "Use Everywhere.Graphics.animate",
        name: "Animate UE links",
        type: "combo",
        options: [ {value:0, text:"Off"}, {value:1, text:"Dots"}, {value:2, text:"Pulse"}, {value:3, text:"Both"}, ],
        defaultValue: 0,
        onChange: settingsCache.onSettingChange,
        tooltip: "Animating links may have a negative impact on UI performance. Consider using Statically distinguish UE links instead."
    },
    {
        id: "Use Everywhere.Graphics.stop_animation_when_running",
        name: "Turn animation off when workflow is running",
        type: "boolean",
        defaultValue: true,
        onChange: settingsCache.onSettingChange,
    },    
    {
        id: "Use Everywhere.Graphics.highlight",
        name: "Highlight connected and connectable inputs",
        type: "boolean",
        defaultValue: true,
        onChange: settingsCache.onSettingChange,
    },
    {
        id: "Use Everywhere.Graphics.preserve edit window position",
        name: "Save restrictions edit window position",
        type: "boolean",
        defaultValue: false,
        onChange: settingsCache.onSettingChange,
        tooltip: "If off, the edit window appears where the mouse is"
    },
    {
        id: "Use Everywhere.Graphics.tooltips",
        name: "Show restrictions as tooltip",
        type: "boolean",
        defaultValue: true,
        onChange: settingsCache.onSettingChange,
    },
    {
        id: "Use Everywhere.Options.connect_to_bypassed",
        name: "Connect to bypassed nodes",
        type: "boolean",
        defaultValue: true,
        onChange: settingsCache.onSettingChange,
        tooltip: "By default UE links are made to the node downstream of bypassed nodes."
    },
    {
        id: "Use Everywhere.Options.connect_to_flexible_inputs",
        name: "Connect if type matches any input option",
        type: "boolean",
        defaultValue: true,
        onChange: settingsCache.onSettingChange,
        tooltip: "If off, 'INT' doesn't link to 'FLOAT,INT'. Note that this setting doesn't imply connection to an 'ANY', that is controlled on a case by case basis"
    },
    {
        id: "Use Everywhere.Options.logging",
        name: "Logging",
        type: "combo",
        options: [ {value:0, text:"Errors Only"}, {value:1, text:"Problems"}, {value:2, text:"Information"}, {value:3, text:"Detail"}, ],
        defaultValue: 1,
        onChange: settingsCache.onSettingChange,
    },
    {
        id: "Use Everywhere.Options.block_graph_validation",
        name: "Block workflow validation",
        type: "boolean",
        defaultValue: true,
        tooltip: "Turn off workflow validation (which tends to replace UE links with real ones)",
        onChange: settingsCache.onSettingChange,
    },
    {
        id: "Use Everywhere.Options.always_modify_graph",
        name: "Always modify graph",
        type: "boolean",
        defaultValue: false,
        tooltip: "If turned on, the UE modifications will apply even if the trigger is unknown. This will enable API exports, but may cause incompatibility with other nodes.",
        onChange: settingsCache.onSettingChange,
    },
    {
        id: "Use Everywhere.Options.use_output_name",
        name: "When connecting, use the output slot's name as the input name",
        type: "boolean",
        defaultValue: false,
        tooltip: "By default the link type is used as the name",
        onChange: settingsCache.onSettingChange,
    },
]

export const SETTINGS = i18ify_settings(_SETTINGS)

const ui_update_settings = [
    "Use Everywhere.Graphics.showlinks",
    "Use Everywhere.Graphics.fuzzlinks",
    "Use Everywhere.Graphics.animate",
    "Use Everywhere.Graphics.stop_animation_when_running",
    "Use Everywhere.Graphics.highlight",
    "Use Everywhere.Language.language",
]
ui_update_settings.forEach((id) => {
    settingsCache.addCallback(id, ()=>{app.graph?.change.bind(app.graph)})
})

function show_connectable(submenu_root, node) {
    if (running_nodes2()) return; // nodes2 doesn't use this mechanism
    node.inputs.forEach((input, i) => {
        const current_element = submenu_root?.querySelector(`:nth-child(${i+1})`);
        if (current_element) current_element.style.borderLeft = (is_connectable(node,input.name)) ? "2px solid #484" : "";
    })
}

export function is_connectable(node, input_name){
    if (node.properties.rejects_ue_links) return false
    const input = node.inputs.find(i => i.name==input_name);
    if (!input) {
        Logger.log_error(`Can't find input ${input_name} on node ${node.title}`);
        return false;
    }
    if (input.widget) {
        return !!(node.properties?.ue_properties?.widget_ue_connectable?.[input_name])
    } else {
        return ! (node.properties?.ue_properties?.input_ue_unconnectable?.[input_name])
    }
}

function toggle_connectable(node, input_name){
    const input = node.inputs.find(i => i.name==input_name);
    const p = node.properties.ue_properties
    if (input.widget) {
        p.widget_ue_connectable[input_name]  = !!!p.widget_ue_connectable?.[input_name];
    } else {
        p.input_ue_unconnectable[input_name] = !!!p.input_ue_unconnectable?.[input_name];
    }  
}

function widget_ue_submenu(value, options, e, menu, node) {
    if (!(node.properties.ue_properties)) node.properties.ue_properties = {}
    if (!(node.properties.ue_properties.widget_ue_connectable)) node.properties.ue_properties.widget_ue_connectable = {};
    if (!(node.properties.ue_properties.input_ue_unconnectable)) node.properties.ue_properties.input_ue_unconnectable = {};

    const label_to_name = {}

    node.inputs
        .filter(i => !i.hidden)
        .filter(i => !i.name?.includes('$$'))
        .forEach((input) => { 
            var label = input.label || input.name
            if (running_nodes2()) {
                label = (is_connectable(node, input.name) ? "☑ " : "☐ ") + label
            } 
            label_to_name[label] = input.name 
        });

    const submenu = new LiteGraph.ContextMenu(
        Object.keys(label_to_name),
        { event: e, callback: function (label) { 
            const parentElement = this?.parentElement 
            const name = label_to_name[label];
            toggle_connectable(node, name);
            shared.linkRenderController.mark_link_list_outdated();
            if (running_nodes2()) {
                this.innerText = (this.innerText.startsWith("☐ ") ? "☑ " : "☐ ") + label.substring(2)
            } else {
                show_connectable(parentElement, node)
            }
            return true; // keep open
        },
        parentMenu: menu, node:node}
    )
    if (!running_nodes2()) show_connectable(submenu.root, node)
}

function show_broadcasting(submenu_root, node) {
    node.outputs.forEach((input, i) => {
        const current_element = submenu_root?.querySelector(`:nth-child(${i+1})`);
        if (current_element) current_element.style.borderLeft = (is_able_to_broadcast(node,input.name)) ? "2px solid #484" : "";
    })
}

function toggle_broadcasting(node, output_name){
    const p = node.properties.ue_properties
    p.output_not_broadcasting[output_name] = output_broadcasting(node, output_name)
}

function output_broadcasting(node, output_name) {
    return !node.properties.ue_properties.output_not_broadcasting[output_name]
}

function output_ue_submenu(value, options, e, menu, node) {
    if (!(node.properties.ue_properties)) node.properties.ue_properties = {}
    if (!(node.properties.ue_properties.output_not_broadcasting)) node.properties.ue_properties.output_not_broadcasting = {};
    
    const label_to_name = {}
    node.outputs.forEach((output) => { 
        var label = output.label || output.name
        if (running_nodes2()) {
            label = (output_broadcasting(node, output.name) ? "☑ " : "☐ ") + label
        } 
        label_to_name[label] = output.name 
    });

    const submenu = new LiteGraph.ContextMenu(
        Object.keys(label_to_name),
        { event: e, callback: function (label) { 
            const parentElement = this?.parentElement 
            const name = label_to_name[label];
            toggle_broadcasting(node, name);
            shared.linkRenderController.mark_link_list_outdated();
            if (running_nodes2()){
                this.innerText = (this.innerText.startsWith("☐ ") ? "☑ " : "☐ ") + label.substring(2)
            } else {
                show_broadcasting(parentElement, node)
            }
            return true; // keep open
        },
        parentMenu: menu, node:node}
    )
    if (!running_nodes2()) show_broadcasting(submenu.root, node)
}

export function add_extra_menu_items(node) {
    const getExtraMenuOptions = node.getExtraMenuOptions;
    node.getExtraMenuOptions = function(_, options) {
        getExtraMenuOptions?.apply(this, arguments);
        options.push(null);
        if (node_can_broadcast(this)) {
            add_restrictions_and_convert(options, this);
        }
        if (!is_UEnode(node)) {
            add_input_and_output_settings(options, node)
        }
        options.push(null);
    }
    node.ue_extra_menu_items_added = true
}

function add_restrictions_and_convert(options, node) {
    options.push(
        {
            content: "Edit restrictions",
            callback: async () => { edit_restrictions(node) },
        }        
    )

    options.push(
        {
            content: "Convert to real links",
            callback: async () => {
                const ues = shared.graphAnalyser.analyse_graph(visible_graph());
                if (ues===null) {
                    Logger.log_problem("Convert to real links failed to get ues")
                    alert("Convert failed - press f12 to see the console log")
                } else {
                    convert_to_links(ues, node);
                    if (is_UEnode(node)) {
                        visible_graph().remove(node);
                    } else { 
                        node.properties.ue_convert = false
                    }
                }
            }
        }
    )
}

function add_input_and_output_settings(options, node) {
    if (node.inputs?.length) {
        options.push(
            {
                content: node.properties.rejects_ue_links ? "Allow UE Links" : "Reject UE Links",
                has_submenu: false,
                callback: () => { node.properties.rejects_ue_links = !!!node.properties.rejects_ue_links  },
            }
        )

        if (!node.properties.rejects_ue_links) {
            options.push(
                {
                    content: "UE Connectable Inputs",
                    has_submenu: true,
                    callback: widget_ue_submenu,
                }            
            )
        }
    }

    if (node.outputs.length) {
        options.push(
            {
                content: node.properties.ue_convert ? "Remove UE broadcasting" : "Add UE broadcasting",
                has_submenu: false,
                callback: () => { node.properties.ue_convert = !!!node.properties.ue_convert },                
            }
        )
        if (node.properties.ue_convert) {
            options.push(
                    {
                        content: "Broadcasting Outputs",
                        has_submenu: true,
                        callback: output_ue_submenu,                
                    }
                )
        }
    }
}

/**
 * remove all UE nodes from the graph, and remove broadcasting from all other nodes.
 */
function remove_ue_nodes(graph) {
    graph._nodes.filter((node)=>is_UEnode(node)).forEach((node)=>{graph.remove(node)})
    graph._nodes.forEach((node)=>{ node.properties.ue_convert = false })
}

export function canvas_menu_settings() {
    const options = []
    options.push(null); // divider
    options.push(
        {
            content: (app.ui.settings.getSettingValue('Use Everywhere.Graphics.showlinks')>0) ? "Hide UE links" : "Show UE links",
            callback: () => {
                const setTo = (app.ui.settings.getSettingValue('Use Everywhere.Graphics.showlinks')>0) ? 0 : 4;
                app.ui.settings.setSettingValue('Use Everywhere.Graphics.showlinks', setTo);
                app.graph.change();
            }
        },
        {
            content: "Convert all UEs (in this graph/subgraph) to real links",
            callback: async () => {
                if (window.confirm("This will convert all links (in this graph/subgraph) created by Use Everywhere to real links, and delete all the Use Everywhere nodes. Is that what you want?")) {
                    shared.linkRenderController.pause("convert");
                    try {
                        const graph = visible_graph()
                        shared.graphAnalyser.modify_graph( graph )
                        remove_ue_nodes( graph )
                    } finally {
                        app.graph.change();
                        shared.linkRenderController.unpause()
                    }
                }
            }
        },
        {
            content: "Convert all UEs to real links",
            callback: async () => {
                if (window.confirm("This will convert all links created by Use Everywhere to real links, and delete all the Use Everywhere nodes. Is that what you want?")) {
                    shared.linkRenderController.pause("convert");
                    try {
                        for_all_graphs(shared.graphAnalyser.modify_graph.bind(shared.graphAnalyser))
                        for_all_graphs(remove_ue_nodes)
                    } finally {
                        app.graph.change();
                        shared.linkRenderController.unpause()
                    }
                    
                }
            }
        },
    );
    if (shared.graphAnalyser.ambiguities.length) {
        options.push({
            content: "Show UE broadcast clashes",
            callback: async () => { 
                alert(shared.graphAnalyser.ambiguities.join("\n")) 
            }
        })
    }
    options.push(null); // divider
    return options
}

